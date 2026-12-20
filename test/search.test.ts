import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as kodik from '../src';
import { json } from './support/fake-kodik';
import { API, apiAnswer, rawItem, TOKEN } from './support/kodik-data';
import { isError, useFakeKodik } from './support/setup';

const fake = useFakeKodik();
const parser = new kodik.KodikParser(TOKEN);

const RESULT_KEYS = [
    'title',
    'title_orig',
    'other_title',
    'type',
    'year',
    'screenshots',
    'shikimori_id',
    'kinopoisk_id',
    'imdb_id',
    'worldart_link',
    'additional_data',
    'material_data',
    'link',
];

describe('search: запрос', () => {
    test('уходит POST на kodik-api.com/search с токеном и параметрами поиска', async () => {
        fake.post(API, '/search', json(apiAnswer([rawItem()])));

        await parser.search('Наруто', 5, true, null, false, false);

        assert.deepEqual(fake.log(), ['POST kodik-api.com/search']);
        assert.equal(fake.requests[0].secure, true);
        assert.deepEqual(fake.requests[0].form, {
            token: TOKEN,
            title: 'Наруто',
            limit: '5',
            with_material_data: 'true',
            strict: 'false',
        });
        assert.match(String(fake.requests[0].headers['content-type']), /^application\/x-www-form-urlencoded/);
    });

    test('по умолчанию просит 50 результатов с материалами', async () => {
        fake.post(API, '/search', json(apiAnswer([rawItem()])));

        await parser.search('Наруто');

        assert.deepEqual(fake.requests[0].form, {
            token: TOKEN,
            title: 'Наруто',
            limit: '50',
            with_material_data: 'true',
            strict: 'false',
        });
    });

    test('limit null заменяется на 50', async () => {
        fake.post(API, '/search', json(apiAnswer([rawItem()])));

        await parser.search('Наруто', null);

        assert.equal(fake.requests[0].form.limit, '50');
    });

    test('strict добавляет пробел в конец названия', async () => {
        fake.post(API, '/search', json(apiAnswer([rawItem()])));

        await parser.search('Наруто', 5, true, null, true);

        assert.equal(fake.requests[0].form.title, 'Наруто ');
        assert.equal(fake.requests[0].form.strict, 'true');
    });

    test('статус уходит параметром anime_status, материалы можно отключить', async () => {
        fake.post(API, '/search', json(apiAnswer([rawItem()])));

        await parser.search('Наруто', 5, false, 'ongoing');

        assert.deepEqual(fake.requests[0].form, {
            token: TOKEN,
            title: 'Наруто',
            limit: '5',
            with_material_data: 'false',
            anime_status: 'ongoing',
            strict: 'false',
        });
    });
});

describe('search: результат', () => {
    test('элемент выдачи превращается в AnimeResult', async () => {
        const raw = rawItem();
        fake.post(API, '/search', json(apiAnswer([raw])));

        const results = await parser.search('Наруто');

        assert.deepEqual(results, [
            {
                title: 'Наруто: Ураганные хроники',
                title_orig: 'Naruto: Shippuuden',
                other_title: 'Наруто 2 сезон',
                type: 'anime-serial',
                year: 2007,
                screenshots: raw.screenshots,
                shikimori_id: '1735',
                kinopoisk_id: '283418',
                imdb_id: 'tt0988824',
                worldart_link: 'http://www.world-art.ru/animation/animation.php?id=6476',
                additional_data: {
                    last_season: 2,
                    last_episode: 500,
                    episodes_count: 500,
                    camrip: false,
                    lgbt: false,
                    blocked_countries: [],
                    blocked_seasons: {},
                },
                material_data: raw.material_data,
                link: raw.link,
            },
        ]);
        assert.deepEqual(Object.keys(results[0]), RESULT_KEYS);
    });

    test('в additional_data попадают остальные поля, кроме служебных', async () => {
        fake.post(API, '/search', json(apiAnswer([rawItem({ mdl_id: 'mdl-7', seasons: { '1': { link: '//x' } } })])));

        const [result] = await parser.search('Наруто');

        assert.deepEqual(Object.keys(result.additional_data), [
            'last_season',
            'last_episode',
            'episodes_count',
            'camrip',
            'lgbt',
            'blocked_countries',
            'blocked_seasons',
            'mdl_id',
            'seasons',
        ]);
        for (const hidden of ['id', 'translation', 'quality', 'created_at', 'updated_at']) {
            assert.equal(hidden in result.additional_data, false, `${hidden} не должно попадать в additional_data`);
        }
    });

    test('необязательные поля, которых нет в ответе, становятся null', async () => {
        const raw = rawItem();
        for (const key of ['other_title', 'shikimori_id', 'kinopoisk_id', 'imdb_id', 'worldart_link', 'material_data']) {
            delete raw[key];
        }
        fake.post(API, '/search', json(apiAnswer([raw])));

        const [result] = await parser.search('Наруто');

        assert.equal(result.other_title, null);
        assert.equal(result.shikimori_id, null);
        assert.equal(result.kinopoisk_id, null);
        assert.equal(result.imdb_id, null);
        assert.equal(result.worldart_link, null);
        assert.equal(result.material_data, null);
        assert.deepEqual(Object.keys(result), RESULT_KEYS);
    });

    test('повторы по названию убираются, остаётся первый', async () => {
        fake.post(
            API,
            '/search',
            json(
                apiAnswer([
                    rawItem({ title: 'Наруто', link: '//kodikplayer.com/serial/1/aaa/720p' }),
                    rawItem({ title: 'Боруто', link: '//kodikplayer.com/serial/2/bbb/720p' }),
                    rawItem({ title: 'Наруто', link: '//kodikplayer.com/serial/3/ccc/720p' }),
                ]),
            ),
        );

        const results = await parser.search('Наруто');

        assert.deepEqual(
            results.map((item) => [item.title, item.link]),
            [
                ['Наруто', '//kodikplayer.com/serial/1/aaa/720p'],
                ['Боруто', '//kodikplayer.com/serial/2/bbb/720p'],
            ],
        );
    });

    test('only_anime оставляет только аниме и аниме-сериалы', async () => {
        fake.post(
            API,
            '/search',
            json(
                apiAnswer([
                    rawItem({ title: 'Сериал', type: 'anime-serial' }),
                    rawItem({ title: 'Дорама', type: 'foreign-serial' }),
                    rawItem({ title: 'Фильм', type: 'anime' }),
                    rawItem({ title: 'Кино', type: 'russian-movie' }),
                ]),
            ),
        );

        const filtered = await parser.search('Наруто', 50, true, null, false, true);
        const everything = await parser.search('Наруто', 50, true, null, false, false);

        assert.deepEqual(
            filtered.map((item) => item.title),
            ['Сериал', 'Фильм'],
        );
        assert.deepEqual(
            everything.map((item) => item.title),
            ['Сериал', 'Дорама', 'Фильм', 'Кино'],
        );
    });

    test('если only_anime отсеял всё, возвращается пустой массив', async () => {
        fake.post(API, '/search', json(apiAnswer([rawItem({ type: 'foreign-serial' })])));

        assert.deepEqual(await parser.search('Наруто', 50, true, null, false, true), []);
    });

    test('пустая выдача - ошибка NoResults', async () => {
        fake.post(API, '/search', json(apiAnswer([])));

        await assert.rejects(parser.search('Такого нет'), isError(kodik.NoResults, 'По запросу "Такого нет" ничего не найдено'));
    });
});

describe('searchById', () => {
    const cases: Array<[kodik.IdType, string]> = [
        ['shikimori', 'shikimori_id'],
        ['kinopoisk', 'kinopoisk_id'],
        ['imdb', 'imdb_id'],
    ];

    for (const [idType, parameter] of cases) {
        test(`id типа ${idType} уходит параметром ${parameter}`, async () => {
            fake.post(API, '/search', json(apiAnswer([rawItem()])));

            await parser.searchById('1735', idType, 3);

            assert.deepEqual(fake.log(), ['POST kodik-api.com/search']);
            assert.deepEqual(fake.requests[0].form, { token: TOKEN, [parameter]: '1735', limit: '3', with_material_data: 'true' });
        });
    }

    test('id можно передать числом, лимит по умолчанию 50', async () => {
        fake.post(API, '/search', json(apiAnswer([rawItem()])));

        await parser.searchById(283418, 'kinopoisk');

        assert.deepEqual(fake.requests[0].form, { token: TOKEN, kinopoisk_id: '283418', limit: '50', with_material_data: 'true' });
    });

    test('результаты преобразуются так же, как в search', async () => {
        fake.post(API, '/search', json(apiAnswer([rawItem({ title: 'Наруто' }), rawItem({ title: 'Наруто' })])));

        const results = await parser.searchById('1735', 'shikimori');

        assert.equal(results.length, 1);
        assert.deepEqual(Object.keys(results[0]), RESULT_KEYS);
    });

    test('неизвестный тип id - ошибка без запроса в сеть', async () => {
        await assert.rejects(
            parser.searchById('1735', 'mal' as kodik.IdType),
            isError(kodik.PostArgumentsError, 'Поддерживаются только id: shikimori, kinopoisk, imdb. Получено: mal'),
        );
        assert.deepEqual(fake.log(), []);
    });

    test('пустая выдача - ошибка NoResults', async () => {
        fake.post(API, '/search', json(apiAnswer([])));

        await assert.rejects(parser.searchById('1735', 'shikimori'), isError(kodik.NoResults, 'По id shikimori "1735" ничего не найдено'));
    });
});
