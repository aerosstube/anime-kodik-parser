import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as kodik from '../src';
import { dropped, failure, html, javascript, json, Reply } from './support/fake-kodik';
import {
    API,
    apiAnswer,
    PLAYER,
    playerFound,
    playerScript,
    rawItem,
    SERIAL_LINK,
    SERIAL_SCRIPT,
    SERIAL_TRANSLATIONS,
    serialPage,
    standardLinks,
    TOKEN,
    TOKEN_REJECTED,
} from './support/kodik-data';
import { failureOf, httpCause, isError, responseBody, useFakeKodik } from './support/setup';

const fake = useFakeKodik();
const parser = new kodik.KodikParser(TOKEN);

/** Все способы обратиться к API: ошибки сервиса они должны сообщать одинаково. */
const apiCalls: Array<[string, string, () => Promise<unknown>]> = [
    ['search', '/search', () => parser.search('Наруто')],
    ['searchById', '/search', () => parser.searchById('1735', 'shikimori')],
    ['getList', '/list', () => parser.getList(5, 1)],
    ['apiRequest', '/search', () => parser.apiRequest('search', { title: 'Наруто' })],
    ['KodikSearch', '/search', () => new kodik.KodikSearch(TOKEN).title('Наруто').execute_async()],
    ['KodikList', '/list', () => new kodik.KodikList(TOKEN).limit(5).execute_async()],
];

describe('ошибки API', () => {
    for (const [name, path, call] of apiCalls) {
        test(`${name}: статус не 2xx - ServiceError с кодом ответа`, async () => {
            fake.post(API, path, failure(500));

            const error = await failureOf(call);

            assert.ok(error instanceof kodik.ServiceError);
            assert.equal(error.message, 'Ошибка при запросе к kodik api. Код: "500"');
            assert.deepEqual(httpCause(error), { axios: true, status: 500, code: 'ERR_BAD_RESPONSE' });
        });

        test(`${name}: сервис не ответил - ServiceError "нет ответа"`, async () => {
            fake.post(API, path, dropped);

            const error = await failureOf(call);

            assert.ok(error instanceof kodik.ServiceError);
            assert.equal(error.message, 'Ошибка при запросе к kodik api. Код: "нет ответа"');
            assert.deepEqual(httpCause(error), { axios: true, status: undefined, code: 'ECONNRESET' });
        });

        test(`${name}: API сообщил о неверном токене - TokenError`, async () => {
            fake.post(API, path, json(TOKEN_REJECTED));

            await assert.rejects(call(), isError(kodik.TokenError, 'Отсутствует или неверный токен'));
        });

        test(`${name}: другая ошибка в ответе API - ServiceError с её текстом`, async () => {
            fake.post(API, path, json({ error: 'Что-то пошло не так' }));

            await assert.rejects(call(), isError(kodik.ServiceError, 'Что-то пошло не так'));
        });
    }

    test('так сервис сейчас отвечает на неверный токен: статус 401', async () => {
        fake.post(API, '/search', json(TOKEN_REJECTED, 401));

        await assert.rejects(parser.search('Наруто'), isError(kodik.ServiceError, 'Ошибка при запросе к kodik api. Код: "401"'));
    });

    test('тело ответа с ошибкой лежит в cause: JSON разобран', async () => {
        fake.post(API, '/search', json(TOKEN_REJECTED, 401));

        assert.deepEqual(responseBody(await failureOf(() => parser.search('Наруто'))), TOKEN_REJECTED);
    });

    test('тело ответа с ошибкой лежит в cause: не JSON остаётся текстом', async () => {
        const page = '<html><body>Сервис временно недоступен</body></html>';
        fake.post(API, '/search', html(page, 502));

        assert.equal(responseBody(await failureOf(() => parser.search('Наруто'))), page);
    });
});

describe('apiRequest', () => {
    test('отправляет токен, фильтры и параметры и возвращает ответ API как есть', async () => {
        const answer = apiAnswer([rawItem()], { prev_page: null, next_page: null });
        fake.post(API, '/list', json(answer));

        const response = await parser.apiRequest('list', { types: 'anime-serial', limit: 1 }, { with_material_data: true });

        assert.deepEqual(response, answer);
        assert.deepEqual(fake.requests[0].form, { token: TOKEN, types: 'anime-serial', limit: '1', with_material_data: 'true' });
        assert.deepEqual(Object.keys(fake.requests[0].form), ['token', 'types', 'limit', 'with_material_data']);
    });

    test('работает с эндпоинтом translations', async () => {
        const answer = { time: '1ms', total: 1, results: [{ id: 610, title: 'AniLibria.TV', count: 1200 }] };
        fake.post(API, '/translations', json(answer));

        assert.deepEqual(await parser.apiRequest('translations'), answer);
        assert.deepEqual(fake.log(), ['POST kodik-api.com/translations']);
    });

    test('неизвестный эндпоинт - ошибка без запроса в сеть', async () => {
        await assert.rejects(
            parser.apiRequest('films'),
            isError(kodik.PostArgumentsError, 'Неизвестный эндпоинт. Ожидался один из: search, list, translations. Получен: "films"'),
        );
        assert.deepEqual(fake.log(), []);
    });

    test('пустая выдача - ошибка NoResults', async () => {
        fake.post(API, '/search', json({ time: '1ms', total: 0, results: [] }));

        await assert.rejects(
            parser.apiRequest('search', { title: 'Такого нет' }),
            isError(kodik.NoResults, 'Сервер вернул ответ с пустым списком результатов.'),
        );
    });
});

describe('ошибки на пути к видео', () => {
    const SERIAL_PAGE_PATH = SERIAL_LINK.replace('//kodikplayer.com', '');
    const TRANSLATION = SERIAL_TRANSLATIONS[1];
    const TRANSLATION_PAGE_PATH = `/serial/${TRANSLATION.mediaId}/${TRANSLATION.mediaHash}/720p`;

    function serveSerial(): void {
        fake.get(API, '/get-player', json(playerFound(SERIAL_LINK)));
        fake.get(PLAYER, SERIAL_PAGE_PATH, html(serialPage()));
        fake.get(PLAYER, TRANSLATION_PAGE_PATH, html(serialPage()));
        fake.get(PLAYER, SERIAL_SCRIPT, javascript(playerScript()));
        fake.post(PLAYER, '/ftor', json(standardLinks()));
    }

    const link = (): Promise<unknown> => parser.getLink('1735', 'shikimori', 2, TRANSLATION.id);
    const info = (): Promise<unknown> => parser.getInfo('1735', 'shikimori');

    const steps: Array<[string, () => void, () => Promise<unknown>, string, number]> = [
        ['getInfo: не ответил поиск плеера', () => fake.get(API, '/get-player', failure(500)), info, 'Ошибка при получении ссылки на данные', 500],
        ['getInfo: не открылась страница плеера', () => fake.get(PLAYER, SERIAL_PAGE_PATH, failure(500)), info, 'Ошибка при получении страницы данных', 500],
        ['getLink: не ответил поиск плеера', () => fake.get(API, '/get-player', failure(503)), link, 'Ошибка при получении ссылки на данные', 503],
        ['getLink: не открылась страница плеера', () => fake.get(PLAYER, SERIAL_PAGE_PATH, failure(404)), link, 'Ошибка при получении страницы данных', 404],
        ['getLink: не открылась страница перевода', () => fake.get(PLAYER, TRANSLATION_PAGE_PATH, failure(500)), link, 'Ошибка при получении страницы серии', 500],
        ['getLink: не загрузился скрипт плеера', () => fake.get(PLAYER, SERIAL_SCRIPT, failure(404)), link, 'Ошибка при получении post link', 404],
        ['getLink: не ответил запрос за ссылками', () => fake.post(PLAYER, '/ftor', failure(500)), link, 'Ошибка при получении ссылки на видео', 500],
    ];

    for (const [name, breakStep, call, message, status] of steps) {
        test(`${name} - ServiceError`, async () => {
            serveSerial();
            breakStep();

            const error = await failureOf(call);

            assert.ok(error instanceof kodik.ServiceError, `получено ${error.constructor.name}: ${error.message}`);
            assert.equal(error.message, message);
            assert.equal(httpCause(error).axios, true);
            assert.equal(httpCause(error).status, status);
        });
    }

    test('тело ответа с ошибкой на любом шаге лежит в cause: JSON разобран', async () => {
        const refusal = { error: 'Слишком много запросов' };
        const broken: Array<[() => void, () => Promise<unknown>]> = [
            [() => fake.get(API, '/get-player', json(refusal, 429)), info],
            [() => fake.get(PLAYER, SERIAL_PAGE_PATH, json(refusal, 429)), info],
            [() => fake.post(PLAYER, '/ftor', json(refusal, 429)), link],
        ];

        for (const [breakStep, call] of broken) {
            serveSerial();
            breakStep();

            assert.deepEqual(responseBody(await failureOf(call)), refusal);
        }
    });

    test('поиск плеера сообщил о неверном токене - TokenError', async () => {
        fake.get(API, '/get-player', json(TOKEN_REJECTED));

        await assert.rejects(info(), isError(kodik.TokenError, 'Отсутствует или неверный токен'));
    });
});

/*
 * Версии 1.x на таком ответе падали с TypeError изнутри библиотеки.
 * Теперь это ошибка пакета, которую можно поймать по классу.
 */
describe('ответ API не в формате JSON', () => {
    const answers: Array<[string, Reply]> = [
        ['страница HTML', html('<html><body>Сервис временно недоступен</body></html>')],
        ['пустое тело', { status: 200, type: 'application/json', body: '' }],
        ['null', json(null)],
    ];

    for (const [label, answer] of answers) {
        test(`${label} - UnexpectedBehavior`, async () => {
            fake.post(API, '/search', answer);

            await assert.rejects(parser.search('Наруто'), isError(kodik.UnexpectedBehavior, 'Сервис вернул ответ в неожиданном формате'));
        });
    }
});
