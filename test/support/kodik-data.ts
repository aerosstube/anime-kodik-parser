/**
 * Образцы ответов Kodik. Разметка страниц, порядок скриптов на них и форма JSON повторяют
 * настоящие ответы сервиса, а подписи, хеши и адреса видео выдуманы.
 */

export const TOKEN = 'test-token';
export const API = 'kodik-api.com';
export const PLAYER = 'kodikplayer.com';

export type Raw = Record<string, unknown>;

/** Элемент выдачи в том виде, в каком его отдаёт API. */
export function rawItem(overrides: Raw = {}): Raw {
    return {
        id: 'serial-39719',
        type: 'anime-serial',
        link: '//kodikplayer.com/serial/39719/0f1e2d3c4b5a69788796a5b4c3d2e1f0/720p',
        title: 'Наруто: Ураганные хроники',
        title_orig: 'Naruto: Shippuuden',
        other_title: 'Наруто 2 сезон',
        translation: { id: 2068, title: '2x2 New', type: 'voice' },
        year: 2007,
        last_season: 2,
        last_episode: 500,
        episodes_count: 500,
        kinopoisk_id: '283418',
        imdb_id: 'tt0988824',
        worldart_link: 'http://www.world-art.ru/animation/animation.php?id=6476',
        shikimori_id: '1735',
        quality: 'HDTVRip 720p',
        camrip: false,
        lgbt: false,
        blocked_countries: [],
        blocked_seasons: {},
        created_at: '2018-01-21T13:18:37Z',
        updated_at: '2019-11-16T22:13:46Z',
        material_data: { title: 'Наруто: Ураганные хроники', anime_kind: 'tv', anime_status: 'released', year: 2007 },
        screenshots: [
            'https://i.kodikres.com/screenshots/seria/940184/1.jpg',
            'https://i.kodikres.com/screenshots/seria/940184/2.jpg',
        ],
        ...overrides,
    };
}

/** Ответ эндпоинтов search и list. */
export function apiAnswer(results: Raw[], extra: Raw = {}): Raw {
    return { time: '1ms', total: results.length, results, ...extra };
}

/** Адрес следующей страницы списка, как его присылает API. */
export function nextPage(next: string): string {
    return `https://kodik-api.com/list?token=${TOKEN}&limit=2&with_material_data=false&next=${next}`;
}

/** Ответ API на неверный токен. */
export const TOKEN_REJECTED = { error: 'Отсутствует или неверный токен' };

export interface TranslationOption {
    readonly id: string;
    /** Текст пункта списка, у сериалов вместе с числом серий. */
    readonly label: string;
    /** Значение data-translation-type. Настоящие значения - voice и subtitles. */
    readonly kind?: string;
    readonly mediaId: string;
    readonly mediaHash: string;
}

export interface Video {
    readonly type: string;
    readonly hash: string;
    readonly id: string;
}

const SIGN = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcde:2612220648';

/** Подписи, которые сервис кладёт в страницу и ждёт обратно в запросе за ссылками. */
export const SIGNATURES = {
    d: 'kodikplayer.com',
    d_sign: `d${SIGN}`,
    pd: 'kodikplayer.com',
    pd_sign: `p${SIGN}`,
    ref: '',
    ref_sign: `r${SIGN}`,
};

const SCRIPT_HASH = 'f0e1d2c3b4a59687f0e1d2c3b4a59687f0e1d2c3b4a59687f0e1d2c3b4a59687';
export const SERIAL_SCRIPT = `/assets/js/app.serial.${SCRIPT_HASH}.js`;
export const MOVIE_SCRIPT = `/assets/js/app.player_single.${SCRIPT_HASH}.js`;

export const SERIAL_TRANSLATIONS: TranslationOption[] = [
    { id: '2068', label: '2x2 New (3 эп.)', kind: 'voice', mediaId: '39719', mediaHash: '0f1e2d3c4b5a69788796a5b4c3d2e1f0' },
    { id: '610', label: 'AniLibria.TV (1-3 эп.)', kind: 'voice', mediaId: '2082', mediaHash: '1a2b3c4d5e6f70811a2b3c4d5e6f7081' },
    { id: '869', label: 'Субтитры (1~3 эп.)', kind: 'subtitles', mediaId: '45180', mediaHash: '7a6b5c4d3e2f10987a6b5c4d3e2f1098' },
];

export const MOVIE_TRANSLATIONS: TranslationOption[] = [
    { id: '609', label: 'AniDUB', kind: 'voice', mediaId: '47826', mediaHash: 'c0ffee00c0ffee00c0ffee00c0ffee00' },
    { id: '767', label: 'SHIZA Project', kind: 'voice', mediaId: '20609', mediaHash: 'd00dfeedd00dfeedd00dfeedd00dfeed' },
];

export const SERIAL_VIDEO: Video = { type: 'seria', hash: 'ab12cd34ef56ab12cd34ef56ab12cd34', id: '1032580' };
export const MOVIE_VIDEO: Video = { type: 'video', hash: 'd00dfeedd00dfeedd00dfeedd00dfeed', id: '20609' };

/** Ответ get-player: адрес страницы плеера. */
export function playerFound(link: string): Raw {
    return { found: true, allowed: 1, quality: 'HDTVRip 720p', translation: '2x2 New', link };
}

export const SERIAL_LINK = '//kodikplayer.com/serial/39719/0f1e2d3c4b5a69788796a5b4c3d2e1f0/720p';
export const MOVIE_LINK = '//kodikplayer.com/video/20609/d00dfeedd00dfeedd00dfeedd00dfeed/720p';

function urlParamsLine(extra: Raw): string {
    return `var urlParams = '${JSON.stringify({ ...SIGNATURES, advert_debug: true, ...extra, first_url: false })}';`;
}

function translationOptions(translations: TranslationOption[], mediaType: string, selected: number): string {
    return translations
        .map(
            (item, index) => `              <option
                value="${item.id}"
                data-id="${item.id}"${item.kind === undefined ? '' : `\n                data-translation-type="${item.kind}"`}
                data-media-id="${item.mediaId}"
                data-media-hash="${item.mediaHash}"
                data-media-type="${mediaType}"
                data-title="${item.label.replace(/ \(.*$/, '')}"${index === selected ? '\n                  selected="selected"' : ''}
              >${item.label}</option>`,
        )
        .join('\n');
}

/** Скрипты в начале body. Порядок такой же, как на настоящей странице: реклама, настройки, данные видео, защита от встраивания. */
function bodyScripts(video: Video | null, translation: { id: number; title: string }, minAge: number): string {
    const info =
        video === null
            ? ''
            : `  var vInfo = {};

   vInfo.type = '${video.type}';
   vInfo.hash = '${video.hash}';
   vInfo.id = '${video.id}';`;
    return `<script src="/adsbygoogle.js"></script>
<script>

  var advertDebug = true;


  var domain = "kodikplayer.com";
  var d_sign = "${SIGNATURES.d_sign}";
  var pd = "kodikplayer.com";
  var pd_sign = "${SIGNATURES.pd_sign}";
  var ref = "";
  var ref_sign = "${SIGNATURES.ref_sign}";
  var user_ip = "203.0.113.7";
  var advertScript = null;
  var mediaGenre = "anime";
  var translationId = ${translation.id};
  var translationTitle = "${translation.title}";
  var country = "XX";

  var customization = true;
  var rate = false;

  var minAge = {
    enabled: true,
    age: ${minAge}
  };
</script>
<script>
var playerLink = ["/assets/js/app.player.${SCRIPT_HASH}.js"];

  playerSettings.block_c = { manifest: false, other: false };

  playerSettings.forceAdvertCount = true;
  playerSettings.country = "XX";

  var parsedStartFrom = {};
  playerSettings.startfrom = parsedStartFrom.startfrom;
  playerSettings.skip = parsedStartFrom.skipObject;

  playerSettings.onlyAdvert = false;


${info}
  </script>
<script>
  $(function () {
    if (!isIframe() && location.hostname !== "localhost") {
      $(".player_box, .share_button, .play_background, .serial-panel, .movie-panel").hide();
    }
  });
</script>`;
}

export interface SerialPageOptions {
    readonly translations?: TranslationOption[] | null;
    /** Сколько серий в списке. null убирает блок со списком. */
    readonly episodes?: number | null;
    readonly video?: Video | null;
    readonly signatures?: boolean;
}

/** Страница плеера сериала. */
export function serialPage(options: SerialPageOptions = {}): string {
    const { translations = SERIAL_TRANSLATIONS, episodes = 3, video = SERIAL_VIDEO, signatures = true } = options;
    const episodeOptions = (indent: string): string =>
        Array.from({ length: episodes ?? 0 }, (_, index) => {
            const number = index + 1;
            return `${indent}<option
${indent}  value="${number}"
${indent}  data-id="${940183 + number}"
${indent}  data-hash="e0e1e2e3e4e5e6e7e8e9eaebecedeef${number % 10}"
${indent}  data-title="${number} серия"
${indent}  data-other-translation="false"
${indent}>${number} серия</option>`;
        }).join('\n');
    // Сервис повторяет список серий дважды: в select и в скрытом блоке по сезонам.
    const seriesBox =
        episodes === null
            ? ''
            : `<div class="serial-series-box">
        <select>
${episodeOptions('            ')}
        </select>
          <div class="series-options">
            <div class="season-2">
${episodeOptions('              ')}
          </div>
      </div>
      </div>`;
    const translationsBox =
        translations === null
            ? ''
            : `<div class="serial-translations-box">
          <select>
${translationOptions(translations, 'serial', 0)}
          </select>
        </div>`;
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Наруто: Ураганные хроники</title>
  <script>
    var serialId = Number(39719);
    var serialHash = "0f1e2d3c4b5a69788796a5b4c3d2e1f0";
    ${signatures ? urlParamsLine({ min_age: 16 }) : ''}
    var playerDomain = "kodikplayer.com";
    var translationId = 2068;
    var translationTitle = "2x2 New";
  </script>
  <script type="text/javascript"  src="${SERIAL_SCRIPT}"></script>
</head>
<body>
${bodyScripts(video, { id: 2068, title: '2x2 New' }, 16)}
  <div class="serial-panel">
      <div class="serial-seasons-box">
        <select>
            <option
              value="2"
              data-serial-id="39719"
              data-serial-hash="0f1e2d3c4b5a69788796a5b4c3d2e1f0"
              data-title="2 сезон"
                selected="selected"
              data-other-translation="false"
                data-translation-title="2x2 New"
            >2 сезон</option>
        </select>
      </div>

      ${seriesBox}

      <div class="serial-next-button disabled">Дальше</div>

        ${translationsBox}
  </div>
</body>
</html>`;
}

export interface MoviePageOptions {
    readonly translations?: TranslationOption[] | null;
    readonly video?: Video | null;
}

/** Страница плеера одиночного видео (фильм, OVA). Списка серий на ней нет. */
export function moviePage(options: MoviePageOptions = {}): string {
    const { translations = MOVIE_TRANSLATIONS, video = MOVIE_VIDEO } = options;
    const translationsBox =
        translations === null
            ? ''
            : `<div class="movie-translations-box">
          <select>
${translationOptions(translations, 'video', 1)}
          </select>
        </div>`;
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Наруто 4</title>
  <script type="text/javascript">
    var type = "video";
    var videoId = "20609";
    ${urlParamsLine({})}
    var translationId = 767;
    var translationTitle = "SHIZA Project";
  </script>
  <script type="text/javascript"  src="${MOVIE_SCRIPT}"></script>
</head>
<body>
${bodyScripts(video, { id: 767, title: 'SHIZA Project' }, 0)}
    <div class="movie-panel">
        ${translationsBox}
    </div>
      <div class="resume-button"></div>
</body>
</html>`;
}

/**
 * Скрипт плеера. Путь запроса за ссылками спрятан в первом вызове $.ajax в виде atob("..."),
 * дальше идут другие вызовы $.ajax, как в настоящем скрипте. null даёт скрипт без этих вызовов.
 */
export function playerScript(linksPath: string | null = '/ftor'): string {
    if (linksPath === null) {
        return '!function(){var n=window.playerSettings;window.parseStartfrom=function(e){return e.replace(/\\s/g,"")}}();';
    }
    const encoded = Buffer.from(linksPath).toString('base64');
    return `!function(){var n=window.playerSettings;function o(e,t){e.bad_user=!0,!0===t.isUpdate&&(e.isUpdate=!0),$.ajax({type:"POST",url:atob("${encoded}"),cache:!1,dataType:"json",data:e,success:function(e){t.successCallback(e)}})}window.parseStartfrom=function(e){return e.replace(/\\s/g,"")};function r(n){$.ajax({type:"POST",url:"/stats",dataType:"json",cache:!1,data:n})}$.ajax({url:cdnCheckLink,type:"GET",cache:!1,success:function(e){playerSettings.cdnIsWorking=!0}})}();`;
}

/** Кодирование адреса видео, как у сервиса: base64, в котором латинские буквы сдвинуты по алфавиту. */
export function encodeLink(address: string, shift = 18): string {
    return Buffer.from(address, 'utf8')
        .toString('base64')
        .replace(/[a-zA-Z]/g, (letter) => {
            const base = letter <= 'Z' ? 65 : 97;
            return String.fromCharCode(((letter.charCodeAt(0) - base + 26 - shift) % 26) + base);
        });
}

/** Каталог с файлами видео. Именно его возвращает getLink. */
export const VIDEO_FOLDER = '//cloud.kodik-storage.test/useruploads/11111111-2222-3333-4444-555555555555/abcdef0123456789abcdef0123456789:2030010100/';

export function videoAddress(quality: string): string {
    return `${VIDEO_FOLDER}${quality}.mp4:hls:manifest.m3u8`;
}

/** Ответ на запрос за ссылками. sources - адрес файла для каждого качества в том виде, в каком его пришлёт сервис. */
export function linksAnswer(sources: Record<string, string>): Raw {
    const links: Record<string, Raw[]> = {};
    for (const [quality, src] of Object.entries(sources)) {
        links[quality] = [{ src, type: 'application/x-mpegURL' }];
    }
    return { advert_script: '', domain: 'kodikplayer.com', default: 360, links, vast: [], reserve_vast: [], ip: '203.0.113.7' };
}

/** Обычный ответ со ссылками: три качества, адреса закодированы. */
export function standardLinks(): Raw {
    return linksAnswer({
        '360': encodeLink(videoAddress('360')),
        '480': encodeLink(videoAddress('480')),
        '720': encodeLink(videoAddress('720')),
    });
}
