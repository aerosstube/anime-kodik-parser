import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as kodik from '../src';
import { html, json } from './support/fake-kodik';
import { API, MOVIE_LINK, moviePage, PLAYER, playerFound, SERIAL_LINK, serialPage, TOKEN } from './support/kodik-data';
import { isError, useFakeKodik } from './support/setup';

const fake = useFakeKodik();
const parser = new kodik.KodikParser(TOKEN);

const SERIAL_PAGE_PATH = SERIAL_LINK.replace('//kodikplayer.com', '');
const MOVIE_PAGE_PATH = MOVIE_LINK.replace('//kodikplayer.com', '');

function serveSerial(page: string = serialPage()): void {
    fake.get(API, '/get-player', json(playerFound(SERIAL_LINK)));
    fake.get(PLAYER, SERIAL_PAGE_PATH, html(page));
}

function serveMovie(page: string = moviePage()): void {
    fake.get(API, '/get-player', json(playerFound(MOVIE_LINK)));
    fake.get(PLAYER, MOVIE_PAGE_PATH, html(page));
}

describe('getInfo', () => {
    test('сериал: число серий и переводы берутся со страницы плеера', async () => {
        serveSerial();

        const info = await parser.getInfo('1735', 'shikimori');

        assert.deepEqual(info, {
            series_count: 3,
            translations: [
                { id: '2068', title: '2x2 New (3 эп.)', type: 'озвучка', is_voice: true },
                { id: '610', title: 'AniLibria.TV (1-3 эп.)', type: 'озвучка', is_voice: true },
                { id: '869', title: 'Субтитры (1~3 эп.)', type: 'субтитры', is_voice: false },
            ],
        });
        assert.deepEqual(fake.log(), ['GET kodik-api.com/get-player', `GET kodikplayer.com${SERIAL_PAGE_PATH}`]);
    });

    const lookups: Array<[kodik.IdType, string]> = [
        ['shikimori', 'shikimoriID'],
        ['kinopoisk', 'kinopoiskID'],
        ['imdb', 'imdbID'],
    ];

    for (const [idType, parameter] of lookups) {
        test(`адрес плеера ищется по id типа ${idType}`, async () => {
            serveSerial();

            await parser.getInfo('1735', idType);

            assert.deepEqual(fake.requests[0].query, {
                title: 'Player',
                hasPlayer: 'false',
                url: `https://kodikdb.com/find-player?${parameter}=1735`,
                token: TOKEN,
                [parameter]: '1735',
            });
        });
    }

    test('одиночное видео: серий нет, переводы берутся из своего блока', async () => {
        serveMovie();

        const info = await parser.getInfo('2472', 'shikimori');

        assert.deepEqual(info, {
            series_count: 0,
            translations: [
                { id: '609', title: 'AniDUB', type: 'озвучка', is_voice: true },
                { id: '767', title: 'SHIZA Project', type: 'озвучка', is_voice: true },
            ],
        });
    });

    test('перевод неизвестного вида помечается как "Неизвестно"', async () => {
        serveSerial(
            serialPage({
                translations: [
                    { id: '1', label: 'Дубляж (3 эп.)', kind: 'dub', mediaId: '10', mediaHash: 'aa' },
                    { id: '2', label: 'Без вида (3 эп.)', mediaId: '11', mediaHash: 'bb' },
                ],
            }),
        );

        assert.deepEqual(await parser.translations('1735', 'shikimori'), [
            { id: '1', title: 'Дубляж (3 эп.)', type: 'Неизвестно', is_voice: false },
            { id: '2', title: 'Без вида (3 эп.)', type: 'Неизвестно', is_voice: false },
        ]);
    });

    test('страница без списков: ноль серий и один перевод-заглушка', async () => {
        serveSerial(serialPage({ translations: null, episodes: null }));

        assert.deepEqual(await parser.getInfo('1735', 'shikimori'), {
            series_count: 0,
            translations: [{ id: '0', title: 'Неизвестно', type: 'Неизвестно', is_voice: false }],
        });
    });

    test('число серий считается по списку выбора, а не по всем пунктам на странице', async () => {
        serveSerial(serialPage({ episodes: 12 }));

        assert.equal(await parser.seriesCount('1735', 'shikimori'), 12);
    });

    test('translations и seriesCount возвращают части getInfo', async () => {
        serveSerial();

        const info = await parser.getInfo('1735', 'shikimori');

        assert.deepEqual(await parser.translations('1735', 'shikimori'), info.translations);
        assert.equal(await parser.seriesCount('1735', 'shikimori'), info.series_count);
    });

    test('плеер не найден - ошибка NoResults', async () => {
        fake.get(API, '/get-player', json({ found: false, allowed: 1, quality: null, translation: null, link: null }));

        await assert.rejects(parser.getInfo('1735', 'shikimori'), isError(kodik.NoResults, 'Нет данных по shikimori id "1735"'));
        assert.deepEqual(fake.log(), ['GET kodik-api.com/get-player']);
    });

    test('неизвестный тип id - ошибка без запроса в сеть', async () => {
        await assert.rejects(parser.getInfo('1735', 'mal' as kodik.IdType), isError(kodik.PostArgumentsError, 'Неизвестный тип id: mal'));
        assert.deepEqual(fake.log(), []);
    });
});
