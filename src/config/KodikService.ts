const endpoints: readonly string[] = ['search', 'list', 'translations'];

export const ApiAddress = {
    origin: 'https://kodik-api.com',
    endpoints,
    searchEndpoint: 'search',
    listEndpoint: 'list',
    defaultEndpoint: 'search',
} as const;

export const ApiParameter = {
    token: 'token',
    title: 'title',
    limit: 'limit',
    withMaterialData: 'with_material_data',
    strict: 'strict',
    animeStatus: 'anime_status',
    next: 'next',
    year: 'year',
    animeKind: 'anime_kind',
    genres: 'genres',
    animeGenres: 'anime_genres',
    shikimoriId: 'shikimori_id',
    kinopoiskId: 'kinopoisk_id',
    imdbId: 'imdb_id',
    sort: 'sort',
    order: 'order',
} as const;

export const ApiField = {
    error: 'error',
    total: 'total',
    time: 'time',
    results: 'results',
    nextPage: 'next_page',
    title: 'title',
    type: 'type',
} as const;

export const ApiDefaults = {
    limit: 50,
    listSeparator: ',',
    strictTitleSuffix: ' ',
} as const;

export interface IdParameters {
    readonly name: string;
    readonly searchParameter: string;
    readonly playerParameter: string;
}

export const IdTypes: readonly IdParameters[] = [
    { name: 'shikimori', searchParameter: ApiParameter.shikimoriId, playerParameter: 'shikimoriID' },
    { name: 'kinopoisk', searchParameter: ApiParameter.kinopoiskId, playerParameter: 'kinopoiskID' },
    { name: 'imdb', searchParameter: ApiParameter.imdbId, playerParameter: 'imdbID' },
];

export const PlayerLookup = {
    url: `${ApiAddress.origin}/get-player`,
    finderUrl: 'https://kodikdb.com/find-player',
    fixedQuery: 'title=Player&hasPlayer=false',
    urlParameter: 'url',
    foundField: 'found',
    linkField: 'link',
    linkScheme: 'https:',
    linkPrefix: '//',
} as const;

export const PlayerMarkup = {
    serialTranslations: 'div.serial-translations-box select option',
    movieTranslations: 'div.movie-translations-box select option',
    seriesOptions: 'div.serial-series-box select option',
    scripts: 'script[src]',
    playerScriptMarker: '/assets/js/app.',
    translationId: 'data-id',
    translationType: 'data-translation-type',
    mediaId: 'data-media-id',
    mediaHash: 'data-media-hash',
    source: 'src',
    urlParams: /\burlParams\s*=\s*'([^']*)'/,
    videoType: /\bvInfo\.type\s*=\s*['"]([^'"]*)['"]/,
    videoHash: /\bvInfo\.hash\s*=\s*['"]([^'"]*)['"]/,
    videoId: /\bvInfo\.id\s*=\s*['"]([^'"]*)['"]/,
    // Путь запроса за ссылками спрятан в скрипте как atob("...") внутри первого $.ajax с таким url.
    linksCall: /\$\.ajax\(\{[^{}]*?\burl\s*:\s*atob\(\s*["']([^"']+)["']\s*\)/,
} as const;

export const PlayerPaths = {
    serialSegment: 'serial',
    movieSegment: 'video',
    quality: '720p',
    episodeQuery: 'min_age=16&first_url=false&season=1',
    episodeParameter: 'episode',
} as const;

export const TranslationLabels = {
    voice: { marker: 'voice', label: 'озвучка', voiced: true },
    subtitles: { marker: 'subtitles', label: 'субтитры', voiced: false },
    unknown: { label: 'Неизвестно', voiced: false },
    placeholderId: '0',
    placeholderTitle: 'Неизвестно',
} as const;

const signatureFields: readonly string[] = ['d', 'd_sign', 'pd', 'pd_sign', 'ref', 'ref_sign'];
const fixedLinkFields: Readonly<Record<string, string>> = { bad_user: 'true', cdn_is_working: 'true' };

export const LinkForm = {
    hash: 'hash',
    id: 'id',
    type: 'type',
    signatureFields,
    fixedFields: fixedLinkFields,
} as const;

export const LinkData = {
    links: 'links',
    source: 'src',
    quality: /^\d+$/,
    openMarker: '//',
    pathSeparator: '/',
    alphabetSize: 26,
    encoded: /^[A-Za-z0-9+/]+={0,2}$/,
    readable: /^[\x21-\x7e]+$/,
} as const;
