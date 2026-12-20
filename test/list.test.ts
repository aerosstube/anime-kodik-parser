import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as kodik from '../src';
import { json, SeenRequest } from './support/fake-kodik';
import { API, apiAnswer, nextPage, rawItem, TOKEN } from './support/kodik-data';
import { useFakeKodik } from './support/setup';

const fake = useFakeKodik();
const parser = new kodik.KodikParser(TOKEN);

const titles = (items: kodik.AnimeResult[]): string[] => items.map((item) => item.title);

/** Три страницы списка по два элемента. На второй и третьей повторяется название с первой. */
function threePages(request: SeenRequest) {
    const page = (names: string[], next: string | null) =>
        json(apiAnswer(names.map((title) => rawItem({ title })), { total: 6, prev_page: null, next_page: next === null ? null : nextPage(next) }));
    if (request.form.next === 'tokTwo') {
        return page(['Блич', 'Наруто'], 'tokThree');
    }
    if (request.form.next === 'tokThree') {
        return page(['Ван-Пис', 'Наруто'], null);
    }
    return page(['Наруто', 'Боруто'], 'tokTwo');
}

describe('getList', () => {
    test('запрашивает kodik-api.com/list и возвращает результаты с курсором следующей страницы', async () => {
        fake.post(API, '/list', threePages);

        const [items, next] = await parser.getList(2, 1, false);

        assert.deepEqual(fake.log(), ['POST kodik-api.com/list']);
        assert.deepEqual(fake.requests[0].form, { token: TOKEN, limit: '2', with_material_data: 'false' });
        assert.deepEqual(titles(items), ['Наруто', 'Боруто']);
        assert.equal(next, 'tokTwo');
    });

    test('по умолчанию одна страница на 50 элементов с материалами', async () => {
        fake.post(API, '/list', threePages);

        await parser.getList();

        assert.deepEqual(fake.log(), ['POST kodik-api.com/list']);
        assert.deepEqual(fake.requests[0].form, { token: TOKEN, limit: '50', with_material_data: 'true' });
    });

    test('листает страницы по курсору из next_page', async () => {
        fake.post(API, '/list', threePages);

        const [items, next] = await parser.getList(2, 2, false);

        assert.deepEqual(
            fake.requests.map((request) => request.form.next),
            [undefined, 'tokTwo'],
        );
        assert.deepEqual(titles(items), ['Наруто', 'Боруто', 'Блич']);
        assert.equal(next, 'tokThree');
    });

    test('повторы по названию убираются через все страницы', async () => {
        fake.post(API, '/list', threePages);

        const [items] = await parser.getList(2, 3, false);

        assert.deepEqual(titles(items), ['Наруто', 'Боруто', 'Блич', 'Ван-Пис']);
    });

    test('когда страницы кончились, курсор равен null', async () => {
        fake.post(API, '/list', threePages);

        const [items, next] = await parser.getList(2, 5, false);

        assert.deepEqual(titles(items), ['Наруто', 'Боруто', 'Блич', 'Ван-Пис']);
        assert.equal(next, null);
    });

    test('start_from продолжает листание с сохранённого курсора', async () => {
        fake.post(API, '/list', threePages);

        const [items, next] = await parser.getList(2, 1, false, null, false, 'tokTwo');

        assert.equal(fake.requests[0].form.next, 'tokTwo');
        assert.deepEqual(titles(items), ['Блич', 'Наруто']);
        assert.equal(next, 'tokThree');
    });

    test('статус уходит параметром anime_status', async () => {
        fake.post(API, '/list', threePages);

        await parser.getList(2, 1, true, 'released');

        assert.deepEqual(fake.requests[0].form, { token: TOKEN, limit: '2', with_material_data: 'true', anime_status: 'released' });
    });

    test('only_anime оставляет только аниме', async () => {
        fake.post(
            API,
            '/list',
            json(apiAnswer([rawItem({ title: 'Аниме', type: 'anime' }), rawItem({ title: 'Дорама', type: 'foreign-serial' })], { next_page: null })),
        );

        const [items] = await parser.getList(2, 1, false, null, true);

        assert.deepEqual(titles(items), ['Аниме']);
    });

    test('элементы списка преобразуются в AnimeResult', async () => {
        fake.post(API, '/list', json(apiAnswer([rawItem()], { next_page: null })));

        const [[item]] = await parser.getList(1, 1, true);

        assert.equal(item.title, 'Наруто: Ураганные хроники');
        assert.equal(item.shikimori_id, '1735');
        assert.deepEqual(item.additional_data, {
            last_season: 2,
            last_episode: 500,
            episodes_count: 500,
            camrip: false,
            lgbt: false,
            blocked_countries: [],
            blocked_seasons: {},
        });
    });

    test('ноль страниц - пустой результат без запросов', async () => {
        assert.deepEqual(await parser.getList(2, 0), [[], null]);
        assert.deepEqual(fake.log(), []);
    });

    test('пустой список - не ошибка', async () => {
        fake.post(API, '/list', json(apiAnswer([], { prev_page: null, next_page: null })));

        assert.deepEqual(await parser.getList(5, 1), [[], null]);
    });
});
