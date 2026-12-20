<p align="right">
  <strong>English</strong> · <a href="./README.ru.md">Русский</a>
</p>

<h1 align="center">@aerosstube/anime-parser-kodik-ts</h1>

<p align="center">
  TypeScript parser and API client for Kodik with strict typing, layered OOP architecture, and offline test coverage.
</p>

<p align="center">
  <a href="#installation">Installation</a> ·
  <a href="#migration-to-120">Migration to 1.2.0</a> ·
  <a href="#usage">Usage</a> ·
  <a href="#types">Types</a> ·
  <a href="#errors">Errors</a> ·
  <a href="#enums">Enums</a> ·
  <a href="#build-and-tests">Build &amp; Tests</a> ·
  <a href="#project-structure">Architecture</a>
</p>

---

## Features

- **Full TypeScript typing** - strict interfaces and enums for search results, translations, player info, options, and API parameters.
- **Layered OOP architecture** - public classes are thin facades backed by internal services assembled in `CompositionRoot`, with a replaceable `HttpTransport` interface.
- **Complete Kodik coverage** - title search, lookup by Shikimori / Kinopoisk / IMDb ID, paginated catalog lists, translation lists, episode counts, direct video link extraction with automatic decoding, and raw API requests.
- **Fluent query builder** - chainable `KodikSearch`, `KodikList`, and `Api` builders for `kodik-api.com`.
- **Low-level HTTP session** - `AsyncSession` and `Response` wrappers over the transport layer.

## Installation

### From npm

```bash
npm install @aerosstube/anime-parser-kodik-ts
```

### For development

```bash
git clone https://github.com/aerosstube/anime-kodik-parser.git
cd anime-kodik-parser
npm install
```

## Migration to 1.2.0

Automatic public token retrieval (`getToken`, `KodikParser.getToken`) has been removed because Kodik now rejects the public token with HTTP `401`.

- A personal Kodik API token is now required.
- Calling `createParser`, `createSearch`, `createList`, or any `KodikParser` / `Api` method without a token immediately throws `TokenError` before sending any network request.

```typescript
// Before (<= 1.1.x)
// const token = await KodikParser.getToken();
// const parser = await createParser();

// Now (>= 1.2.0)
import { createParser } from '@aerosstube/anime-parser-kodik-ts';

const parser = await createParser(process.env.KODIK_TOKEN!);
```

## Usage

### Core classes and factories

You can create instances either via async factories (`createParser`, `createSearch`, `createList`) - which validate token presence right away - or directly via constructors.

```typescript
import {
    createParser,
    createSearch,
    createList,
    KodikParser,
} from '@aerosstube/anime-parser-kodik-ts';

const token = process.env.KODIK_TOKEN!;

// Create parser via factory or constructor
const parser = await createParser(token);
// or: const parser = new KodikParser(token);

// Search anime by title
const results = await parser.search('Наруто', 10, true, null, false, true);

// Search by external ID ('shikimori' | 'kinopoisk' | 'imdb')
const byId = await parser.searchById('1735', 'shikimori', 10);

// Paginated catalog list: returns [items, nextPageCursor]
const [items, nextPage] = await parser.getList(20, 2, true, null, true, null);

// Player info (translations and series count)
const info = await parser.getInfo('1735', 'shikimori');
const translations = await parser.translations('1735', 'shikimori');
const count = await parser.seriesCount('1735', 'shikimori');

// Direct video link and best available quality (e.g. 720)
const [link, quality] = await parser.getLink('1735', 'shikimori', 1, '609');

// Raw request to a supported kodik-api.com endpoint ('search' | 'list' | 'translations')
const raw = await parser.apiRequest('search', { shikimori_id: '1735' }, { limit: 5 });
```

#### `KodikParser` methods

| Method | Signature | Description |
| --- | --- | --- |
| `search` | `(title, limit = 50, include_material_data = true, anime_status = null, strict = false, only_anime = false) => Promise<AnimeResult[]>` | Searches titles by name, deduplicates by title, optionally filters anime only |
| `searchById` | `(id, id_type, limit = 50) => Promise<AnimeResult[]>` | Searches by `shikimori`, `kinopoisk`, or `imdb` ID |
| `getList` | `(limit_per_page = 50, pages_to_parse = 1, include_material_data = true, anime_status = null, only_anime = false, start_from = null) => Promise<[AnimeResult[], string \| null]>` | Fetches one or more catalog pages and returns results with the next cursor |
| `getInfo` | `(id, id_type) => Promise<AnimeInfo>` | Loads player page metadata (`translations` and `series_count`) |
| `translations` | `(id, id_type) => Promise<Translation[]>` | Returns available translations for a title |
| `seriesCount` | `(id, id_type) => Promise<number>` | Returns the number of episodes (`0` for single videos/movies) |
| `getLink` | `(id, id_type, seria_num, translation_id) => Promise<[string, number]>` | Resolves and decodes the video stream folder URL and its max quality |
| `apiRequest` | `(endpoint, filters = {}, parameters = {}) => Promise<Record<string, unknown>>` | Sends a direct POST request to `search`, `list`, or `translations` |

### Fluent API

`KodikSearch`, `KodikList`, and `Api` build query parameters via method chaining and execute asynchronously with `execute_async()`.

```typescript
import {
    Api,
    createSearch,
    createList,
    AnimeKind,
    AnimeGenres,
    SortList,
    OrderList,
} from '@aerosstube/anime-parser-kodik-ts';

const token = process.env.KODIK_TOKEN!;

// Search via fluent builder (/search)
const search = await createSearch(token);
const searchResponse = await search
    .title('Атака титанов')
    .limit(5)
    .year(2013)
    .anime_kind(AnimeKind.TV)
    .anime_genres([AnimeGenres.ACTION, AnimeGenres.DRAMA])
    .execute_async();

// List via fluent builder (/list)
const list = await createList(token);
const listResponse = await list
    .limit(10)
    .sort(SortList.YEAR)
    .order(OrderList.DESC)
    .anime_genres([AnimeGenres.ACTION])
    .execute_async();

// Generic Api builder with custom initial parameters and endpoint
const api = new Api(token, false, { types: Api.Types.ANIME_SERIAL }, 'list');
const rawResponse = await api
    .limit(5)
    .year(2020)
    .execute_async(true); // return_json = true returns the full raw API JSON
```

Chainable methods available on `Api` (and inherited by `KodikSearch` and `KodikList`):
`title(value)`, `limit(value = 50)`, `year(value)`, `anime_kind(kind)`, `genres(values)`, `anime_genres(values)`, `shikimori_id(id)`, `kinopoisk_id(id)`, `imdb_id(id)`.

Additional methods on `KodikList`:
`sort(value)`, `order(value)`.

> Note: Synchronous `execute()` is not supported and throws an `Error`. Always use `execute_async(return_json?: boolean)`.

### Low-level HTTP session

`AsyncSession` exposes `get` and `post` methods returning `Response` instances. Non-2xx responses and network failures propagate the underlying HTTP client error directly.

```typescript
import { AsyncSession, Response } from '@aerosstube/anime-parser-kodik-ts';

const session = new AsyncSession();

const getRes: Response = await session.get('https://example.com/data', {
    headers: { 'x-client': 'my-app' },
    timeout: 5000,
});

console.log(getRes.status, getRes.status_code, getRes.url);
const parsed = getRes.json<{ ok: boolean }>();

const postRes = await session.post('https://example.com/submit', {
    data: { title: 'Naruto' },
    headers: { 'content-type': 'application/json' },
});
console.log(postRes.text);
```

## Types

All public types are exported from the package root (`src/types.ts`):

```typescript
export interface AnimeResult {
    title: string;
    title_orig: string;
    other_title: string | null;
    type: string;
    year: number;
    screenshots: string[];
    shikimori_id: string | null;
    kinopoisk_id: string | null;
    imdb_id: string | null;
    worldart_link: string | null;
    additional_data: Record<string, unknown>;
    material_data: Record<string, unknown> | null;
    link: string;
    id?: string;
    episodes_count?: number;
}

export interface Translation {
    id: string;
    title: string;
    name?: string;
    type: string;
    is_voice: boolean;
}

export interface AnimeInfo {
    translations: Translation[];
    series_count: number;
    [key: string]: unknown;
}

export interface SearchResponse {
    total: number;
    time: string;
    results: AnimeResult[];
}

export type IdType = 'shikimori' | 'kinopoisk' | 'imdb';

export interface ApiOptions {
    token?: string | null;
    allow_warnings?: boolean;
    _args?: Record<string, unknown>;
    _endpoint?: string | null;
}

export interface SearchOptions {
    title?: string;
    limit?: number;
    include_material_data?: boolean;
    anime_status?: string | null;
    strict?: boolean;
    only_anime?: boolean;
}

export interface RequestOptions {
    headers?: Record<string, string>;
    timeout?: number;
    [key: string]: unknown;
}
```

## Errors

All library errors inherit from the common base class `KodikError` (`src/errors/KodikError.ts`), which extends `Error`, sets `error.name` to the concrete class name, and preserves the underlying error in `cause` when passed `{ cause }`.

All 11 error classes are exported individually as well as via the `errors` map:

```typescript
import { TokenError, NoResults, ServiceError, errors } from '@aerosstube/anime-parser-kodik-ts';

// errors.TokenError === TokenError
```

| Error class | Description |
| --- | --- |
| `TokenError` | Missing or rejected Kodik API token |
| `ServiceError` | Kodik API / HTTP service error (keeps the transport error in `cause`) |
| `PostArgumentsError` | Invalid endpoint, ID type, or request arguments |
| `NoResults` | Search or lookup returned no results |
| `UnexpectedBehavior` | Unexpected response format or missing player page markup/script |
| `QualityNotFound` | Requested video quality could not be found |
| `AgeRestricted` | Content has age restrictions |
| `TooManyRequests` | Rate limit exceeded |
| `ContentBlocked` | Content is blocked |
| `ServiceIsOverloaded` | Kodik service is overloaded |
| `DecryptionFailure` | Failed to decode the video link |

## Enums

All enums are exported from the package root and are also available as static properties on `Api` (`Api.AnimeKind`, `Api.Types`, `Api.AnimeGenres`, `Api.Sort`, `Api.Order`).

```typescript
import {
    AnimeKind,
    Types,
    AnimeGenres,
    SortList,
    OrderList,
} from '@aerosstube/anime-parser-kodik-ts';
```

### `AnimeKind`

`TV` (`'tv'`), `TV13` (`'tv13'`), `TV24` (`'tv24'`), `TV48` (`'tv48'`), `MOVIE` (`'movie'`), `SPECIAL` (`'special'`), `OVA` (`'ova'`), `ONA` (`'ona'`), `MUSIC` (`'music'`).

### `Types`

`FOREIGN_MOVIE` (`'foreign-movie'`), `SOVIET_CARTOON` (`'soviet-cartoon'`), `FOREIGN_CARTOON` (`'foreign-cartoon'`), `RUSSIAN_CARTOON` (`'russian-cartoon'`), `ANIME` (`'anime'`), `RUSSIAN_MOVIE` (`'russian-movie'`), `CARTOON_SERIAL` (`'cartoon-serial'`), `DOCUMENTARY_SERIAL` (`'documentary-serial'`), `RUSSIAN_SERIAL` (`'russian-serial'`), `FOREIGN_SERIAL` (`'foreign-serial'`), `ANIME_SERIAL` (`'anime-serial'`), `MULTI_PART_FILM` (`'multi-part-film'`).

### `AnimeGenres`

`MILITARY` (`'Военное'`), `DRAMA` (`'Драма'`), `HISTORY` (`'Исторический'`), `ACTION` (`'Экшен'`), `ADVENTURES` (`'Приключения'`), `SENEN` (`'Сёнен'`), `FANTASY` (`'Фэнтези'`), `COMEDY` (`'Комедия'`), `MARTIAL_ARTS` (`'Боевые искусства'`), `ROMANCE` (`'Романтика'`), `PSYCHOLOGICAL` (`'Психологическое'`), `THRILLER` (`'Триллер'`), `EVERYDAY_LIFE` (`'Повседневность'`), `SUPERNATURAL` (`'Сверхъестественное'`), `SPORT` (`'Спорт'`), `SCHOOL` (`'Школа'`), `MUSIC` (`'Музыка'`), `FANTASTIKA` (`'Фантастика'`), `SAMURAI` (`'Самураи'`).

### `SortList` and `OrderList`

- `SortList`: `YEAR` (`'year'`), `CREATED_AT` (`'created_at'`), `UPDATED_AT` (`'updated_at'`), `KINOPOISK_RATING` (`'kinopoisk_rating'`), `IMDB_RATING` (`'imdb_rating'`), `SHIKIMORI_RATING` (`'shikimori_rating'`).
- `OrderList`: `ASC` (`'asc'`), `DESC` (`'desc'`).

## Build and Tests

```bash
# Compile TypeScript to dist/
npm run build

# Run 162 offline tests in test/ using node:test (no network or token required)
npm test

# Live check against real Kodik via src/example.ts
npm run test:live

# Run the usage example directly via ts-node
npm run example
```

- `npm test` type-checks `test/` and runs all 162 offline tests via the built-in `node:test` runner (`tsc -p test && node -r ts-node/register/transpile-only --test test/*.test.ts`). Tests use a local stub server (`test/support/fake-kodik.ts`) and fictional fixtures (`test/support/kodik-data.ts`), require no network access or API token, require Node.js >= 18, and are verified on Node 22.
- `npm run test:live` builds the package and runs `dist/example.js` against the live Kodik service.

## Project Structure

Public classes (`KodikParser`, `Api`, `KodikSearch`, `KodikList`, `AsyncSession`) are thin facades. Internal classes receive their dependencies via constructors. The object graph is assembled in `composition/CompositionRoot.ts`, and HTTP transport is defined by `HttpTransport` so it can be replaced in tests or custom integrations.

```text
src/
├── index.ts                  # public package exports
├── example.ts                # usage example and live test (npm run test:live)
├── KodikParser.ts            # parser facade
├── factories.ts              # createParser, createSearch, createList
├── enums.ts                  # enums (OrderList, SortList, AnimeKind, Types, AnimeGenres)
├── types.ts                  # public TypeScript interfaces and types
├── composition/
│   └── CompositionRoot.ts    # single place assembling the object graph
├── config/
│   ├── KodikService.ts       # service URLs, parameter names, player page markup patterns
│   └── Messages.ts           # error message templates
├── errors/
│   ├── KodikError.ts         # common base error class with cause support
│   └── index.ts              # eleven error classes and errors map
├── http/
│   ├── HttpTransport.ts      # transport interface, request and reply types
│   ├── ReplyBody.ts          # response body (parsed JSON or raw string)
│   ├── TransportFailure.ts   # transport failure with status and original error
│   ├── AxiosTransport.ts     # axios-based transport implementation
│   ├── Response.ts           # HTTP response (public class)
│   └── AsyncSession.ts       # HTTP session facade (public class)
├── core/
│   ├── Credentials.ts        # token storage and presence check
│   ├── RawObject.ts          # boundary validation for raw service data
│   ├── FormParameters.ts     # immutable ordered form parameters
│   ├── ServiceChannel.ts     # service requests converting transport failures to ServiceError
│   ├── AnswerReader.ts       # JSON response reader and error field mapping
│   └── IdKind.ts             # external ID mapping (shikimori, kinopoisk, imdb)
├── api/
│   ├── KodikApi.ts           # API client interface
│   ├── KodikApiClient.ts     # POST requests to kodik-api.com
│   ├── ApiEndpoint.ts        # endpoint validation and URL resolution
│   ├── ApiPayload.ts         # API payload wrapper (total, time, results, next cursor)
│   └── DirectQueries.ts      # direct query execution for apiRequest and execute_async
├── catalog/
│   ├── CatalogService.ts     # search, searchById, getList, and pagination
│   ├── ResultCollector.ts    # result filtering and deduplication by title
│   ├── TitleFilter.ts        # only_anime filter
│   ├── AnimeResultMapper.ts  # maps raw API items to AnimeResult
│   └── ResultField.ts        # field extraction rules for results
├── player/
│   ├── PlayerService.ts      # getInfo and getLink workflows
│   ├── PlayerLocator.ts      # get-player lookup
│   ├── PlayerAddress.ts      # player page URL resolution
│   ├── PlayerSite.ts         # fetching player pages, script, and link data
│   ├── PlayerPage.ts         # player page HTML parsing
│   ├── MediaLayout.ts        # page layout handling (series vs single video)
│   ├── TranslationKind.ts    # translation kind (voice, subtitles, unknown)
│   ├── PlayerScript.ts       # extracting links endpoint path from player script
│   ├── UrlParams.ts          # urlParams signatures from player page
│   ├── VideoIdentity.ts      # video type, hash, and id extraction
│   ├── LinksQuery.ts         # form payload for requesting video links
│   ├── VideoLinks.ts         # video links response and best quality selection
│   ├── LinkEncoding.ts       # link encodings (plain, shifted base64)
│   └── LinkDecoder.ts        # video link decoding across supported encodings
└── fluent/
    ├── Api.ts                # fluent request builder base class
    ├── KodikSearch.ts        # builder for the search endpoint
    ├── KodikList.ts          # builder for the list endpoint
    └── Response.ts           # execute_async response object
```

## Requirements

- **Node.js** >= 14 (for using the library)
- **Node.js** >= 18 (for running the offline `node:test` suite)
- **TypeScript** >= 5.0
- **Dependencies**: `axios`, `cheerio`

## License

[MIT](./LICENSE)
