import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as kodik from '../src';
import { html, javascript, json } from './support/fake-kodik';
import {
    API,
    encodeLink,
    linksAnswer,
    MOVIE_LINK,
    MOVIE_SCRIPT,
    MOVIE_TRANSLATIONS,
    MOVIE_VIDEO,
    moviePage,
    PLAYER,
    playerFound,
    playerScript,
    SERIAL_LINK,
    SERIAL_SCRIPT,
    SERIAL_TRANSLATIONS,
    SERIAL_VIDEO,
    serialPage,
    SIGNATURES,
    standardLinks,
    TOKEN,
    Video,
    VIDEO_FOLDER,
    videoAddress,
} from './support/kodik-data';
import { isError, useFakeKodik } from './support/setup';

const fake = useFakeKodik();
const parser = new kodik.KodikParser(TOKEN);

const SERIAL_PAGE_PATH = SERIAL_LINK.replace('//kodikplayer.com', '');
const MOVIE_PAGE_PATH = MOVIE_LINK.replace('//kodikplayer.com', '');

/** Видео на странице выбранного перевода. Отличается от видео первой страницы. */
const TRANSLATED: Video = { type: 'seria', hash: 'beefbeefbeefbeefbeefbeefbeefbeef', id: '1453' };
const ANILIBRIA = SERIAL_TRANSLATIONS[1];
const ANILIBRIA_PAGE_PATH = `/serial/${ANILIBRIA.mediaId}/${ANILIBRIA.mediaHash}/720p`;
const ANIDUB = MOVIE_TRANSLATIONS[0];
const ANIDUB_PAGE_PATH = `/video/${ANIDUB.mediaId}/${ANIDUB.mediaHash}/720p`;

/** Весь путь до ссылки на серию сериала. Отдельные ответы тест может переопределить. */
function serveSerial(): void {
    fake.get(API, '/get-player', json(playerFound(SERIAL_LINK)));
    fake.get(PLAYER, SERIAL_PAGE_PATH, html(serialPage()));
    fake.get(PLAYER, ANILIBRIA_PAGE_PATH, html(serialPage({ video: TRANSLATED })));
    fake.get(PLAYER, SERIAL_SCRIPT, javascript(playerScript()));
    fake.post(PLAYER, '/ftor', json(standardLinks()));
}

function serveMovie(): void {
    fake.get(API, '/get-player', json(playerFound(MOVIE_LINK)));
    fake.get(PLAYER, MOVIE_PAGE_PATH, html(moviePage()));
    fake.get(PLAYER, ANIDUB_PAGE_PATH, html(moviePage({ video: { type: 'video', hash: ANIDUB.mediaHash, id: ANIDUB.mediaId } })));
    fake.get(PLAYER, MOVIE_SCRIPT, javascript(playerScript()));
    fake.post(PLAYER, '/ftor', json(standardLinks()));
}

/** Ответ со ссылками в трёх качествах, адреса записаны так, как решит write. */
const linksWritten = (write: (address: string) => string) =>
    json(linksAnswer({ '360': write(videoAddress('360')), '480': write(videoAddress('480')), '720': write(videoAddress('720')) }));

const linksForm = (video: Video): Record<string, string> => ({
    hash: video.hash,
    id: video.id,
    type: video.type,
    ...SIGNATURES,
    bad_user: 'true',
    cdn_is_working: 'true',
});

describe('getLink: сериал', () => {
    test('возвращает каталог с видео и лучшее качество', async () => {
        serveSerial();

        const result = await parser.getLink('1735', 'shikimori', 2, '610');

        assert.deepEqual(result, [VIDEO_FOLDER, 720]);
    });

    test('идёт за ссылкой через страницу выбранного перевода, скрипт плеера и запрос за ссылками', async () => {
        serveSerial();

        await parser.getLink('1735', 'shikimori', 2, '610');

        assert.deepEqual(fake.log(), [
            'GET kodik-api.com/get-player',
            `GET kodikplayer.com${SERIAL_PAGE_PATH}`,
            `GET kodikplayer.com${ANILIBRIA_PAGE_PATH}`,
            `GET kodikplayer.com${SERIAL_SCRIPT}`,
            'POST kodikplayer.com/ftor',
        ]);
        assert.deepEqual(
            fake.requests.map((request) => request.secure),
            [true, true, true, true, true],
        );
        assert.deepEqual(fake.requests[2].query, { min_age: '16', first_url: 'false', season: '1', episode: '2' });
        assert.deepEqual(fake.requests[4].form, linksForm(TRANSLATED));
    });

    test('подписи берутся с первой страницы, а данные видео и скрипт плеера - со страницы перевода', async () => {
        serveSerial();
        const OTHER_SCRIPT = '/assets/js/app.serial.0123456789abcdef.js';
        const translated = serialPage({ video: TRANSLATED })
            .split(SIGNATURES.d_sign)
            .join('d-sign-of-translation-page')
            .split(SERIAL_SCRIPT)
            .join(OTHER_SCRIPT);
        fake.get(PLAYER, ANILIBRIA_PAGE_PATH, html(translated));
        fake.get(PLAYER, OTHER_SCRIPT, javascript(playerScript('/kor')));
        fake.post(PLAYER, '/kor', json(standardLinks()));

        await parser.getLink('1735', 'shikimori', 2, '610');

        assert.deepEqual(fake.sent('GET', PLAYER, SERIAL_SCRIPT), []);
        assert.deepEqual(fake.sent('POST', PLAYER, '/kor')[0].form, linksForm(TRANSLATED));
    });

    test('номер перевода можно передать числом', async () => {
        serveSerial();

        await parser.getLink('1735', 'shikimori', 2, 610);

        assert.equal(fake.sent('GET', PLAYER, ANILIBRIA_PAGE_PATH).length, 1);
    });

    test('перевод 0 - берётся видео с первой страницы', async () => {
        serveSerial();

        const result = await parser.getLink('1735', 'shikimori', 1, '0');

        assert.deepEqual(result, [VIDEO_FOLDER, 720]);
        assert.deepEqual(fake.log(), [
            'GET kodik-api.com/get-player',
            `GET kodikplayer.com${SERIAL_PAGE_PATH}`,
            `GET kodikplayer.com${SERIAL_SCRIPT}`,
            'POST kodikplayer.com/ftor',
        ]);
        assert.deepEqual(fake.requests[3].form, linksForm(SERIAL_VIDEO));
    });

    test('перевод 0 остаётся на первой странице, даже если пункт с таким номером есть в списке', async () => {
        serveSerial();
        const numberedZero = { id: '0', label: 'Перевод с номером 0', kind: 'voice', mediaId: ANILIBRIA.mediaId, mediaHash: ANILIBRIA.mediaHash };
        fake.get(PLAYER, SERIAL_PAGE_PATH, html(serialPage({ translations: [...SERIAL_TRANSLATIONS, numberedZero] })));

        await parser.getLink('1735', 'shikimori', 1, '0');

        assert.deepEqual(fake.sent('GET', PLAYER, ANILIBRIA_PAGE_PATH), []);
        assert.deepEqual(fake.sent('POST', PLAYER, '/ftor')[0].form, linksForm(SERIAL_VIDEO));
    });

    test('перевода нет на странице - берётся видео с первой страницы', async () => {
        serveSerial();

        const result = await parser.getLink('1735', 'shikimori', 1, '99999');

        assert.deepEqual(result, [VIDEO_FOLDER, 720]);
        assert.deepEqual(fake.sent('POST', PLAYER, '/ftor')[0].form, linksForm(SERIAL_VIDEO));
    });
});

describe('getLink: одиночное видео', () => {
    test('серия 0 ведёт на страницу видео выбранного перевода', async () => {
        serveMovie();

        const result = await parser.getLink('2472', 'shikimori', 0, '609');

        assert.deepEqual(result, [VIDEO_FOLDER, 720]);
        assert.deepEqual(fake.log(), [
            'GET kodik-api.com/get-player',
            `GET kodikplayer.com${MOVIE_PAGE_PATH}`,
            `GET kodikplayer.com${ANIDUB_PAGE_PATH}`,
            `GET kodikplayer.com${MOVIE_SCRIPT}`,
            'POST kodikplayer.com/ftor',
        ]);
        assert.deepEqual(fake.requests[2].query, { min_age: '16', first_url: 'false', season: '1', episode: '0' });
        assert.deepEqual(fake.requests[4].form, linksForm({ type: 'video', hash: ANIDUB.mediaHash, id: ANIDUB.mediaId }));
    });

    test('перевод 0 - берётся видео с первой страницы', async () => {
        serveMovie();

        await parser.getLink('2472', 'shikimori', 0, '0');

        assert.deepEqual(fake.sent('POST', PLAYER, '/ftor')[0].form, linksForm(MOVIE_VIDEO));
    });
});

/*
 * Версии 1.x за страницей перевода, скриптом и ссылками всегда ходили на kodikplayer.com,
 * даже когда сервис отдавал плеер на другом домене. Теперь домен берётся из ответа сервиса.
 */
describe('getLink: плеер на другом домене', () => {
    const MIRROR = 'kodik-mirror.test';

    test('все запросы идут на домен из ответа поиска плеера', async () => {
        fake.get(API, '/get-player', json(playerFound(SERIAL_LINK.replace(PLAYER, MIRROR))));
        fake.get(MIRROR, SERIAL_PAGE_PATH, html(serialPage()));
        fake.get(MIRROR, ANILIBRIA_PAGE_PATH, html(serialPage({ video: TRANSLATED })));
        fake.get(MIRROR, SERIAL_SCRIPT, javascript(playerScript()));
        fake.post(MIRROR, '/ftor', json(standardLinks()));

        assert.deepEqual(await parser.getLink('1735', 'shikimori', 2, '610'), [VIDEO_FOLDER, 720]);
        assert.deepEqual(fake.log(), [
            'GET kodik-api.com/get-player',
            `GET ${MIRROR}${SERIAL_PAGE_PATH}`,
            `GET ${MIRROR}${ANILIBRIA_PAGE_PATH}`,
            `GET ${MIRROR}${SERIAL_SCRIPT}`,
            `POST ${MIRROR}/ftor`,
        ]);
    });
});

/*
 * Версии 1.x брали скрипт по его месту на странице: без скрипта плеера они запрашивали
 * соседний скрипт или сообщали, что не нашли данные видео. Теперь об этом говорит своя ошибка.
 */
describe('getLink: страница без скрипта плеера', () => {
    test('ошибка UnexpectedBehavior без запроса за скриптом', async () => {
        serveSerial();
        fake.get(PLAYER, SERIAL_PAGE_PATH, html(serialPage().split(SERIAL_SCRIPT).join('/assets/js/vendor.js')));

        await assert.rejects(parser.getLink('1735', 'shikimori', 1, '0'), isError(kodik.UnexpectedBehavior, 'Скрипт плеера не найден на странице'));
        assert.deepEqual(fake.log(), ['GET kodik-api.com/get-player', `GET kodikplayer.com${SERIAL_PAGE_PATH}`]);
    });
});

describe('getLink: ссылки из ответа сервиса', () => {
    test('качество - наибольшее из присланных, в каком бы порядке они ни шли', async () => {
        serveSerial();
        fake.post(
            PLAYER,
            '/ftor',
            json(
                linksAnswer({
                    '720': encodeLink(videoAddress('720')),
                    '1080': encodeLink(videoAddress('1080')),
                    '360': encodeLink(videoAddress('360')),
                }),
            ),
        );

        assert.deepEqual(await parser.getLink('1735', 'shikimori', 1, '0'), [VIDEO_FOLDER, 1080]);
    });

    test('единственное качество возвращается как есть', async () => {
        serveSerial();
        fake.post(PLAYER, '/ftor', json(linksAnswer({ '360': encodeLink(videoAddress('360')) })));

        assert.deepEqual(await parser.getLink('1735', 'shikimori', 1, '0'), [VIDEO_FOLDER, 360]);
    });

    for (const shift of [0, 1, 13, 18, 25]) {
        test(`адрес расшифровывается при сдвиге алфавита ${shift}`, async () => {
            serveSerial();
            fake.post(PLAYER, '/ftor', linksWritten((address) => encodeLink(address, shift)));

            assert.deepEqual(await parser.getLink('1735', 'shikimori', 1, '0'), [VIDEO_FOLDER, 720]);
        });
    }

    test('незакодированный адрес возвращается без схемы и имени файла', async () => {
        serveSerial();

        fake.post(PLAYER, '/ftor', linksWritten((address) => address));
        assert.deepEqual(await parser.getLink('1735', 'shikimori', 1, '0'), [VIDEO_FOLDER, 720]);

        fake.post(PLAYER, '/ftor', linksWritten((address) => `https:${address}`));
        assert.deepEqual(await parser.getLink('1735', 'shikimori', 1, '0'), [VIDEO_FOLDER, 720]);
    });

    test('путь запроса за ссылками берётся из скрипта плеера', async () => {
        serveSerial();
        fake.get(PLAYER, SERIAL_SCRIPT, javascript(playerScript('/kor')));
        fake.post(PLAYER, '/kor', json(standardLinks()));

        assert.deepEqual(await parser.getLink('1735', 'shikimori', 1, '0'), [VIDEO_FOLDER, 720]);
        assert.equal(fake.sent('POST', PLAYER, '/kor').length, 1);
        assert.equal(fake.sent('POST', PLAYER, '/ftor').length, 0);
    });
});

describe('getLink: неожиданные ответы сервиса', () => {
    test('на странице нет подписей', async () => {
        serveSerial();
        fake.get(PLAYER, SERIAL_PAGE_PATH, html(serialPage({ signatures: false })));

        await assert.rejects(parser.getLink('1735', 'shikimori', 1, '0'), isError(kodik.UnexpectedBehavior, 'urlParams не найден на странице'));
    });

    test('на странице нет данных о видео', async () => {
        serveSerial();
        fake.get(PLAYER, SERIAL_PAGE_PATH, html(serialPage({ video: null })));

        await assert.rejects(
            parser.getLink('1735', 'shikimori', 1, '0'),
            isError(kodik.UnexpectedBehavior, 'Не удалось извлечь video type/hash/id из скрипта'),
        );
    });

    test('в скрипте плеера нет адреса запроса', async () => {
        serveSerial();
        fake.get(PLAYER, SERIAL_SCRIPT, javascript(playerScript(null)));

        await assert.rejects(parser.getLink('1735', 'shikimori', 1, '0'), isError(kodik.UnexpectedBehavior, '$.ajax не найден в скрипте'));
    });

    for (const [label, answer] of [
        ['нет поля links', { advert_script: '', default: 360 }],
        ['links пуст', { default: 360, links: {} }],
    ] as const) {
        test(`в ответе нет ссылок: ${label}`, async () => {
            serveSerial();
            fake.post(PLAYER, '/ftor', json(answer));

            await assert.rejects(
                parser.getLink('1735', 'shikimori', 1, '0'),
                isError(kodik.UnexpectedBehavior, 'Ответ не содержит ссылки на видео в ожидаемом формате'),
            );
        });
    }

    test('ссылку не удалось расшифровать', async () => {
        serveSerial();
        fake.post(PLAYER, '/ftor', json(linksAnswer({ '360': '!!!!not-base64-at-all!!!!', '720': '%%%%' })));

        await assert.rejects(parser.getLink('1735', 'shikimori', 1, '0'), isError(kodik.DecryptionFailure, 'Не удалось расшифровать ссылку'));
    });
});
