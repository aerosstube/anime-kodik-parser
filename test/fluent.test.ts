import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as kodik from '../src';
import { json } from './support/fake-kodik';
import { API, apiAnswer, nextPage, rawItem, TOKEN } from './support/kodik-data';
import { isError, useFakeKodik } from './support/setup';

const fake = useFakeKodik();

describe('KodikSearch', () => {
    test('цепочка методов собирает параметры запроса к search', async () => {
        fake.post(API, '/search', json(apiAnswer([rawItem()])));

        await new kodik.KodikSearch(TOKEN)
            .title('Атака титанов')
            .limit(3)
            .year(2013)
            .anime_kind(kodik.AnimeKind.TV)
            .genres(['драма', 'боевик'])
            .anime_genres([kodik.AnimeGenres.ACTION, kodik.AnimeGenres.DRAMA])
            .execute_async();

        assert.deepEqual(fake.log(), ['POST kodik-api.com/search']);
        assert.deepEqual(fake.requests[0].form, {
            token: TOKEN,
            title: 'Атака титанов',
            limit: '3',
            year: '2013',
            anime_kind: 'tv',
            genres: 'драма,боевик',
            anime_genres: 'Экшен,Драма',
        });
    });

    test('поиск по id внешних сервисов', async () => {
        fake.post(API, '/search', json(apiAnswer([rawItem()])));

        await new kodik.KodikSearch(TOKEN).shikimori_id('1735').kinopoisk_id('283418').imdb_id('tt0988824').execute_async();

        assert.deepEqual(fake.requests[0].form, { token: TOKEN, shikimori_id: '1735', kinopoisk_id: '283418', imdb_id: 'tt0988824' });
    });

    test('limit без аргумента равен 50', async () => {
        fake.post(API, '/search', json(apiAnswer([rawItem()])));

        await new kodik.KodikSearch(TOKEN).title('Наруто').limit().execute_async();

        assert.equal(fake.requests[0].form.limit, '50');
    });

    test('execute_async возвращает total, time и результаты в том виде, в каком их прислал API', async () => {
        const raw = rawItem();
        fake.post(API, '/search', json({ time: '7ms', total: 1, results: [raw] }));

        const response = await new kodik.KodikSearch(TOKEN).title('Наруто').execute_async();

        assert.deepEqual({ ...response }, { total: 1, time: '7ms', results: [raw] });
    });

    test('execute_async(true) возвращает ответ API целиком', async () => {
        const answer = { time: '7ms', total: 1, prev_page: null, next_page: nextPage('abc'), results: [rawItem()] };
        fake.post(API, '/search', json(answer));

        const response = await new kodik.KodikSearch(TOKEN).title('Наруто').execute_async(true);

        assert.deepEqual(response, answer);
    });

    test('объект можно использовать повторно, повторный вызов метода заменяет значение', async () => {
        fake.post(API, '/search', json(apiAnswer([rawItem()])));
        const search = new kodik.KodikSearch(TOKEN).title('Наруто').limit(3);

        await search.execute_async();
        await search.title('Боруто').execute_async();

        assert.deepEqual(
            fake.requests.map((request) => request.form),
            [
                { token: TOKEN, title: 'Наруто', limit: '3' },
                { token: TOKEN, title: 'Боруто', limit: '3' },
            ],
        );
    });

    test('пустая выдача - ошибка NoResults', async () => {
        fake.post(API, '/search', json({ time: '1ms', total: 0, results: [] }));

        await assert.rejects(
            new kodik.KodikSearch(TOKEN).title('Такого нет').execute_async(),
            isError(kodik.NoResults, 'Сервер вернул ответ с пустым списком результатов.'),
        );
    });

    test('синхронный execute не поддерживается', () => {
        assert.throws(() => new kodik.KodikSearch(TOKEN).title('Наруто').execute(), {
            name: 'Error',
            message: 'Синхронный execute не поддерживается. Используйте execute_async',
        });
        assert.deepEqual(fake.log(), []);
    });
});

describe('KodikList', () => {
    test('цепочка методов собирает параметры запроса к list', async () => {
        fake.post(API, '/list', json(apiAnswer([rawItem()])));

        await new kodik.KodikList(TOKEN)
            .limit(5)
            .sort(kodik.SortList.YEAR)
            .order(kodik.OrderList.DESC)
            .anime_genres(['Экшен'])
            .execute_async();

        assert.deepEqual(fake.log(), ['POST kodik-api.com/list']);
        assert.deepEqual(fake.requests[0].form, { token: TOKEN, limit: '5', sort: 'year', order: 'desc', anime_genres: 'Экшен' });
    });

    test('результаты возвращаются без преобразования', async () => {
        const raw = rawItem();
        fake.post(API, '/list', json(apiAnswer([raw], { prev_page: null, next_page: nextPage('abc') })));

        const response = await new kodik.KodikList(TOKEN).limit(1).execute_async();

        assert.deepEqual({ ...response }, { total: 1, time: '1ms', results: [raw] });
    });
});

describe('Api', () => {
    test('без указания эндпоинта работает с search', async () => {
        fake.post(API, '/search', json(apiAnswer([rawItem()])));

        await new kodik.Api(TOKEN).title('Наруто').execute_async();

        assert.deepEqual(fake.log(), ['POST kodik-api.com/search']);
    });

    test('принимает начальные параметры и эндпоинт', async () => {
        fake.post(API, '/list', json(apiAnswer([rawItem()])));

        await new kodik.Api(TOKEN, false, { limit: 7, types: 'anime-serial' }, 'list').year(2020).execute_async();

        assert.deepEqual(fake.log(), ['POST kodik-api.com/list']);
        assert.deepEqual(fake.requests[0].form, { token: TOKEN, limit: '7', types: 'anime-serial', year: '2020' });
    });
});
