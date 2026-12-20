import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as kodik from '../src';
import { failure, json } from './support/fake-kodik';
import { failureOf, useFakeKodik } from './support/setup';

const fake = useFakeKodik();
const HOST = 'example.test';

describe('Response', () => {
    test('хранит статус, текст и адрес', () => {
        const response = new kodik.Response(200, '{"found":true}', 'https://example.test/data');

        assert.deepEqual({ ...response }, { status: 200, status_code: 200, text: '{"found":true}', url: 'https://example.test/data' });
    });

    test('json разбирает текст', () => {
        assert.deepEqual(new kodik.Response(200, '{"found":true}', 'https://example.test/data').json(), { found: true });
    });

    test('json бросает ошибку разбора, если текст не JSON', () => {
        assert.throws(() => new kodik.Response(200, '<html>', 'https://example.test/data').json(), SyntaxError);
    });
});

describe('AsyncSession', () => {
    test('get возвращает Response с телом ответа строкой', async () => {
        fake.get(HOST, '/data', json({ found: true }));

        const response = await new kodik.AsyncSession().get('https://example.test/data?page=2', { headers: { 'x-client': 'tests' } });

        assert.ok(response instanceof kodik.Response);
        assert.deepEqual({ ...response }, { status: 200, status_code: 200, text: '{"found":true}', url: 'https://example.test/data?page=2' });
        assert.deepEqual(fake.requests[0].query, { page: '2' });
        assert.equal(fake.requests[0].headers['x-client'], 'tests');
    });

    // Так вели себя версии 1.x: HTTP-клиент разбирает JSON, и text собирается из разобранного значения.
    test('text: тело в формате JSON пересобирается без пробелов, остальное остаётся как есть', async () => {
        const bodies: Array<[string, string]> = [
            ['{ "found" : true,\n  "ids": [1, 2] }', '{"found":true,"ids":[1,2]}'],
            ['5', '5'],
            ['null', 'null'],
            ['"abc"', 'abc'],
            ['', ''],
            ['<p>нет</p>', '<p>нет</p>'],
            ['{"found": ', '{"found": '],
        ];

        for (const [body, text] of bodies) {
            fake.get(HOST, '/data', { status: 200, type: 'application/json', body });

            assert.equal((await new kodik.AsyncSession().get('https://example.test/data')).text, text);
        }
    });

    test('post отправляет объект как JSON', async () => {
        fake.post(HOST, '/submit', json({ accepted: true }));

        const response = await new kodik.AsyncSession().post('https://example.test/submit', { data: { title: 'Наруто' } });

        assert.equal(response.text, '{"accepted":true}');
        assert.deepEqual(JSON.parse(fake.requests[0].body), { title: 'Наруто' });
        assert.match(String(fake.requests[0].headers['content-type']), /^application\/json/);
    });

    test('post отправляет строку как есть', async () => {
        fake.post(HOST, '/submit', json({ accepted: true }));

        await new kodik.AsyncSession().post('https://example.test/submit', {
            data: 'title=test',
            headers: { 'content-type': 'application/x-www-form-urlencoded' },
        });

        assert.equal(fake.requests[0].body, 'title=test');
        assert.deepEqual(fake.requests[0].form, { title: 'test' });
    });

    test('статус не 2xx пробрасывает ошибку HTTP-клиента', async () => {
        fake.get(HOST, '/missing', failure(404));

        const error = await failureOf(() => new kodik.AsyncSession().get('https://example.test/missing'));

        assert.equal((error as { isAxiosError?: boolean }).isAxiosError, true);
        assert.equal((error as { response?: { status?: number } }).response?.status, 404);
    });

    test('в ошибке HTTP-клиента тело ответа в формате JSON разобрано', async () => {
        fake.get(HOST, '/missing', json({ reason: 'нет такой страницы' }, 404));

        const error = await failureOf(() => new kodik.AsyncSession().get('https://example.test/missing'));

        assert.deepEqual((error as { response?: { data?: unknown } }).response?.data, { reason: 'нет такой страницы' });
    });
});
