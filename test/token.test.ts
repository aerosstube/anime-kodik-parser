import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as kodik from '../src';
import { json } from './support/fake-kodik';
import { API, apiAnswer, rawItem, TOKEN } from './support/kodik-data';
import { isError, useFakeKodik } from './support/setup';

/*
 * Токен обязателен. Версии 1.x без токена скачивали общий публичный токен,
 * но API его больше не принимает, поэтому теперь пакет сразу сообщает об ошибке.
 */
const MISSING = 'Токен Kodik не передан. Публичный токен больше не поддерживается, передайте свой токен';

type Factory = (token?: string | null) => Promise<unknown>;

const factories: Record<string, Factory> = {
    createParser: kodik.createParser as Factory,
    createSearch: kodik.createSearch as Factory,
    createList: kodik.createList as Factory,
};

const absent: Array<[string, string | null | undefined]> = [
    ['без аргумента', undefined],
    ['null', null],
    ['пустая строка', ''],
];

const fake = useFakeKodik();

describe('обязательный токен', () => {
    for (const [name, create] of Object.entries(factories)) {
        for (const [label, token] of absent) {
            test(`${name} без токена (${label}) отклоняется с TokenError`, async () => {
                await assert.rejects(create(token), isError(kodik.TokenError, MISSING));
                assert.deepEqual(fake.log(), []);
            });
        }
    }

    test('KodikParser без токена создаётся, но любой вызов бросает TokenError до запроса в сеть', async () => {
        const parser = new kodik.KodikParser();
        const calls: Array<() => Promise<unknown>> = [
            () => parser.search('Наруто'),
            () => parser.searchById('1735', 'shikimori'),
            () => parser.getList(),
            () => parser.apiRequest('search', { title: 'Наруто' }),
            () => parser.getInfo('1735', 'shikimori'),
            () => parser.translations('1735', 'shikimori'),
            () => parser.seriesCount('1735', 'shikimori'),
            () => parser.getLink('1735', 'shikimori', 1, '610'),
        ];
        for (const call of calls) {
            await assert.rejects(call(), isError(kodik.TokenError, MISSING));
        }
        assert.deepEqual(fake.log(), []);
    });

    test('KodikSearch, KodikList и Api без токена бросают TokenError при выполнении запроса', async () => {
        await assert.rejects(new kodik.KodikSearch().title('Наруто').execute_async(), isError(kodik.TokenError, MISSING));
        await assert.rejects(new kodik.KodikList().limit(5).execute_async(), isError(kodik.TokenError, MISSING));
        await assert.rejects(new kodik.Api(null).title('Наруто').execute_async(), isError(kodik.TokenError, MISSING));
        assert.deepEqual(fake.log(), []);
    });

    test('автоматического получения токена больше нет', () => {
        assert.equal('getToken' in kodik, false);
        assert.equal('getToken' in kodik.KodikParser, false);
    });
});

describe('фабрики с токеном', () => {
    test('создают объекты без обращения к сети', async () => {
        assert.ok((await kodik.createParser(TOKEN)) instanceof kodik.KodikParser);
        assert.ok((await kodik.createSearch(TOKEN)) instanceof kodik.KodikSearch);
        assert.ok((await kodik.createList(TOKEN)) instanceof kodik.KodikList);
        assert.deepEqual(fake.log(), []);
    });

    test('созданные объекты работают с переданным токеном', async () => {
        fake.post(API, '/search', json(apiAnswer([rawItem()])));
        fake.post(API, '/list', json(apiAnswer([rawItem()])));

        await (await kodik.createParser(TOKEN)).search('Наруто');
        await (await kodik.createSearch(TOKEN)).title('Наруто').execute_async();
        await (await kodik.createList(TOKEN)).limit(1).execute_async();

        assert.deepEqual(fake.log(), ['POST kodik-api.com/search', 'POST kodik-api.com/search', 'POST kodik-api.com/list']);
        assert.deepEqual(
            fake.requests.map((request) => request.form.token),
            [TOKEN, TOKEN, TOKEN],
        );
    });
});
