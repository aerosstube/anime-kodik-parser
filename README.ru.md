<p align="right">
  <a href="./README.md">English</a> · <strong>Русский</strong>
</p>

<h1 align="center">@aerosstube/anime-parser-kodik-ts</h1>

<p align="center">
  TypeScript-парсер и клиент API для Kodik со строгой типизацией, слоистой ООП-архитектурой и офлайн-тестами.
</p>

<p align="center">
  <a href="#установка">Установка</a> ·
  <a href="#миграция-на-120">Миграция на 1.2.0</a> ·
  <a href="#использование">Использование</a> ·
  <a href="#типы">Типы</a> ·
  <a href="#ошибки">Ошибки</a> ·
  <a href="#константы-enums">Константы</a> ·
  <a href="#сборка-и-тесты">Сборка и тесты</a> ·
  <a href="#структура-проекта">Архитектура</a>
</p>

---

## Возможности

- **Полная типизация TypeScript** - строгие интерфейсы и перечисления для результатов поиска, озвучек, сведений о плеере, опций и параметров API.
- **Слоистая ООП-архитектура** - публичные классы выступают тонкими фасадами поверх внутренних сервисов, граф зависимостей собирается в `CompositionRoot`, а HTTP-транспорт описан интерфейсом `HttpTransport` и может быть подменён.
- **Все основные сценарии Kodik** - поиск по названию, поиск по ID Shikimori / Kinopoisk / IMDb, постраничное получение списков, список переводов, число серий, извлечение и расшифровка прямой ссылки на видео, а также прямые запросы к API.
- **Fluent API** - цепочечные построители `KodikSearch`, `KodikList` и `Api` для `kodik-api.com`.
- **Низкоуровневая HTTP-сессия** - классы `AsyncSession` и `Response` поверх транспортного слоя.

## Установка

### Из npm

```bash
npm install @aerosstube/anime-parser-kodik-ts
```

### Для разработки

```bash
git clone https://github.com/aerosstube/anime-kodik-parser.git
cd anime-kodik-parser
npm install
```

## Миграция на 1.2.0

Автоматическое получение публичного токена (`getToken`, `KodikParser.getToken`) удалено, потому что Kodik отклоняет публичный токен с кодом `401`.

- Теперь личный токен Kodik обязателен.
- Вызов `createParser`, `createSearch`, `createList`, а также методов `KodikParser` и `Api` без токена сразу бросает `TokenError`, не отправляя запрос в сеть.

```typescript
// Раньше (<= 1.1.x)
// const token = await KodikParser.getToken();
// const parser = await createParser();

// Сейчас (>= 1.2.0)
import { createParser } from '@aerosstube/anime-parser-kodik-ts';

const parser = await createParser(process.env.KODIK_TOKEN!);
```

## Использование

### Основные классы и фабрики

Экземпляры можно создавать через асинхронные фабрики (`createParser`, `createSearch`, `createList`) - они проверяют наличие токена сразу - либо напрямую через конструкторы.

```typescript
import {
    createParser,
    createSearch,
    createList,
    KodikParser,
} from '@aerosstube/anime-parser-kodik-ts';

const token = process.env.KODIK_TOKEN!;

// Создание парсера через фабрику или конструктор
const parser = await createParser(token);
// или: const parser = new KodikParser(token);

// Поиск аниме по названию
const results = await parser.search('Наруто', 10, true, null, false, true);

// Поиск по внешнему ID ('shikimori' | 'kinopoisk' | 'imdb')
const byId = await parser.searchById('1735', 'shikimori', 10);

// Постраничный список каталога: возвращает [результаты, курсор следующей страницы]
const [items, nextPage] = await parser.getList(20, 2, true, null, true, null);

// Сведения из плеера (переводы и количество серий)
const info = await parser.getInfo('1735', 'shikimori');
const translations = await parser.translations('1735', 'shikimori');
const count = await parser.seriesCount('1735', 'shikimori');

// Ссылка на серию и максимальное доступное качество (например, 720)
const [link, quality] = await parser.getLink('1735', 'shikimori', 1, '609');

// Прямой запрос к эндпоинту kodik-api.com ('search' | 'list' | 'translations')
const raw = await parser.apiRequest('search', { shikimori_id: '1735' }, { limit: 5 });
```

#### Методы `KodikParser`

| Метод | Сигнатура | Назначение |
| --- | --- | --- |
| `search` | `(title, limit = 50, include_material_data = true, anime_status = null, strict = false, only_anime = false) => Promise<AnimeResult[]>` | Поиск по названию с удалением повторов по `title` и опциональным фильтром только по аниме |
| `searchById` | `(id, id_type, limit = 50) => Promise<AnimeResult[]>` | Поиск по ID `shikimori`, `kinopoisk` или `imdb` |
| `getList` | `(limit_per_page = 50, pages_to_parse = 1, include_material_data = true, anime_status = null, only_anime = false, start_from = null) => Promise<[AnimeResult[], string \| null]>` | Постраничная выборка каталога и курсор следующей страницы |
| `getInfo` | `(id, id_type) => Promise<AnimeInfo>` | Разбор страницы плеера (`translations` и `series_count`) |
| `translations` | `(id, id_type) => Promise<Translation[]>` | Список доступных переводов |
| `seriesCount` | `(id, id_type) => Promise<number>` | Число серий (`0` для фильмов и одиночных видео) |
| `getLink` | `(id, id_type, seria_num, translation_id) => Promise<[string, number]>` | Получение и расшифровка ссылки на папку потока и максимального качества |
| `apiRequest` | `(endpoint, filters = {}, parameters = {}) => Promise<Record<string, unknown>>` | Прямой POST-запрос к `search`, `list` или `translations` |

### Fluent API

`KodikSearch`, `KodikList` и `Api` собирают параметры запроса цепочкой вызовов и выполняют его асинхронно через `execute_async()`.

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

// Поиск через fluent-построитель (/search)
const search = await createSearch(token);
const searchResponse = await search
    .title('Атака титанов')
    .limit(5)
    .year(2013)
    .anime_kind(AnimeKind.TV)
    .anime_genres([AnimeGenres.ACTION, AnimeGenres.DRAMA])
    .execute_async();

// Список через fluent-построитель (/list)
const list = await createList(token);
const listResponse = await list
    .limit(10)
    .sort(SortList.YEAR)
    .order(OrderList.DESC)
    .anime_genres([AnimeGenres.ACTION])
    .execute_async();

// Базовый построитель Api с начальными параметрами и эндпоинтом
const api = new Api(token, false, { types: Api.Types.ANIME_SERIAL }, 'list');
const rawResponse = await api
    .limit(5)
    .year(2020)
    .execute_async(true); // return_json = true возвращает полный сырой JSON ответа API
```

Цепочечные методы `Api` (наследуются `KodikSearch` и `KodikList`):
`title(value)`, `limit(value = 50)`, `year(value)`, `anime_kind(kind)`, `genres(values)`, `anime_genres(values)`, `shikimori_id(id)`, `kinopoisk_id(id)`, `imdb_id(id)`.

Дополнительные методы `KodikList`:
`sort(value)`, `order(value)`.

> Примечание: синхронный метод `execute()` не поддерживается и бросает `Error`. Всегда используйте `execute_async(return_json?: boolean)`.

### Низкоуровневая HTTP-сессия

`AsyncSession` предоставляет методы `get` и `post`, возвращающие экземпляры `Response`. При сетевых сбоях и статусах вне `2xx` наружу пробрасывается исходная ошибка HTTP-клиента.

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
    data: { title: 'Наруто' },
    headers: { 'content-type': 'application/json' },
});
console.log(postRes.text);
```

## Типы

Все публичные типы экспортируются из корня пакета (`src/types.ts`):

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

## Ошибки

Все ошибки библиотеки наследуются от общего базового класса `KodikError` (`src/errors/KodikError.ts`), который расширяет `Error`, выставляет `error.name` по имени конкретного класса и сохраняет исходную ошибку в поле `cause` при передаче `{ cause }`.

Все 11 классов ошибок экспортируются по отдельности и в виде карты `errors`:

```typescript
import { TokenError, NoResults, ServiceError, errors } from '@aerosstube/anime-parser-kodik-ts';

// errors.TokenError === TokenError
```

| Класс ошибки | Описание |
| --- | --- |
| `TokenError` | Токен Kodik не передан или отклонён сервисом |
| `ServiceError` | Ошибка Kodik API или HTTP-запроса (исходная ошибка транспорта сохраняется в `cause`) |
| `PostArgumentsError` | Неверный эндпоинт, тип ID или аргументы запроса |
| `NoResults` | Поиск или выборка не вернули результатов |
| `UnexpectedBehavior` | Неожиданный формат ответа или отсутствие нужной разметки/скрипта на странице плеера |
| `QualityNotFound` | Запрошенное качество видео не найдено |
| `AgeRestricted` | Контент имеет возрастные ограничения |
| `TooManyRequests` | Превышен лимит запросов |
| `ContentBlocked` | Контент заблокирован |
| `ServiceIsOverloaded` | Сервис Kodik перегружен |
| `DecryptionFailure` | Не удалось расшифровать ссылку на видео |

## Константы (Enums)

Все перечисления экспортируются из корня пакета и также доступны как статические поля класса `Api` (`Api.AnimeKind`, `Api.Types`, `Api.AnimeGenres`, `Api.Sort`, `Api.Order`).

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

### `SortList` и `OrderList`

- `SortList`: `YEAR` (`'year'`), `CREATED_AT` (`'created_at'`), `UPDATED_AT` (`'updated_at'`), `KINOPOISK_RATING` (`'kinopoisk_rating'`), `IMDB_RATING` (`'imdb_rating'`), `SHIKIMORI_RATING` (`'shikimori_rating'`).
- `OrderList`: `ASC` (`'asc'`), `DESC` (`'desc'`).

## Сборка и тесты

```bash
# Компиляция TypeScript в dist/
npm run build

# Запуск 162 офлайн-тестов в test/ на node:test (без сети и токена)
npm test

# Живая проверка на настоящем Kodik через src/example.ts
npm run test:live

# Запуск примера использования через ts-node
npm run example
```

- `npm test` проверяет типы в `test/` и запускает 162 офлайн-теста на встроенном раннере `node:test` (`tsc -p test && node -r ts-node/register/transpile-only --test test/*.test.ts`). Тесты работают с локальным подставным сервером (`test/support/fake-kodik.ts`) и вымышленными фикстурами (`test/support/kodik-data.ts`), не требуют сети и токена, требуют Node.js >= 18 и проверены на Node 22.
- `npm run test:live` собирает пакет и запускает `dist/example.js` против настоящего сервиса Kodik.

## Структура проекта

Публичные классы (`KodikParser`, `Api`, `KodikSearch`, `KodikList`, `AsyncSession`) - тонкие фасады. Работу выполняют внутренние классы, которые получают зависимости через конструктор. Граф объектов собирается в `composition/CompositionRoot.ts`, а HTTP-транспорт описан интерфейсом `HttpTransport` и может быть подменён.

```text
src/
├── index.ts                  # публичные экспорты пакета
├── example.ts                # пример использования и живой тест (npm run test:live)
├── KodikParser.ts            # фасад парсера
├── factories.ts              # createParser, createSearch, createList
├── enums.ts                  # перечисления (OrderList, SortList, AnimeKind, Types, AnimeGenres)
├── types.ts                  # публичные типы и интерфейсы TypeScript
├── composition/
│   └── CompositionRoot.ts    # единственное место сборки графа объектов
├── config/
│   ├── KodikService.ts       # адреса сервиса, имена параметров, разметка страницы плеера
│   └── Messages.ts           # тексты ошибок
├── errors/
│   ├── KodikError.ts         # базовый класс ошибок с поддержкой cause
│   └── index.ts              # одиннадцать классов ошибок и объект errors
├── http/
│   ├── HttpTransport.ts      # интерфейс транспорта, запрос и ответ
│   ├── ReplyBody.ts          # тело ответа (разобранный JSON или исходная строка)
│   ├── TransportFailure.ts   # сбой транспорта со статусом и исходной ошибкой
│   ├── AxiosTransport.ts     # транспорт на axios
│   ├── Response.ts           # HTTP-ответ (публичный класс)
│   └── AsyncSession.ts       # фасад HTTP-сессии (публичный класс)
├── core/
│   ├── Credentials.ts        # токен и проверка его наличия
│   ├── RawObject.ts          # проверка сырых данных сервиса на границе
│   ├── FormParameters.ts     # неизменяемый упорядоченный набор параметров формы
│   ├── ServiceChannel.ts     # запросы к сервису, сбой транспорта становится ServiceError
│   ├── AnswerReader.ts       # JSON-ответ сервиса и разбор поля error
│   └── IdKind.ts             # таблица типов id (shikimori, kinopoisk, imdb)
├── api/
│   ├── KodikApi.ts           # интерфейс клиента API
│   ├── KodikApiClient.ts     # POST-запросы к kodik-api.com
│   ├── ApiEndpoint.ts        # допустимый эндпоинт и его адрес
│   ├── ApiPayload.ts         # ответ API (total, time, results, следующая страница)
│   └── DirectQueries.ts      # прямой запрос для apiRequest и execute_async
├── catalog/
│   ├── CatalogService.ts     # search, searchById, getList и листание страниц
│   ├── ResultCollector.ts    # отбор результатов и удаление повторов по title
│   ├── TitleFilter.ts        # фильтр only_anime
│   ├── AnimeResultMapper.ts  # сырой элемент превращается в AnimeResult
│   └── ResultField.ts        # правила заполнения полей результата
├── player/
│   ├── PlayerService.ts      # сценарии getInfo и getLink
│   ├── PlayerLocator.ts      # запрос get-player
│   ├── PlayerAddress.ts      # адреса страниц плеера
│   ├── PlayerSite.ts         # загрузка страниц, скрипта и данных ссылок
│   ├── PlayerPage.ts         # разбор страницы плеера
│   ├── MediaLayout.ts        # вид страницы (сериал или одиночное видео)
│   ├── TranslationKind.ts    # вид перевода (озвучка, субтитры, неизвестно)
│   ├── PlayerScript.ts       # путь запроса за ссылками из скрипта плеера
│   ├── UrlParams.ts          # подписи urlParams со страницы
│   ├── VideoIdentity.ts      # type, hash и id видео
│   ├── LinksQuery.ts         # форма запроса за ссылками
│   ├── VideoLinks.ts         # ответ со ссылками и выбор лучшего качества
│   ├── LinkEncoding.ts       # способы кодирования ссылки (открытая, base64 со сдвигом)
│   └── LinkDecoder.ts        # расшифровка ссылки перебором способов
└── fluent/
    ├── Api.ts                # fluent-построитель запроса
    ├── KodikSearch.ts        # построитель для эндпоинта search
    ├── KodikList.ts          # построитель для эндпоинта list
    └── Response.ts           # результат execute_async
```

## Требования

- **Node.js** >= 14 (для работы библиотеки)
- **Node.js** >= 18 (для запуска офлайн-тестов `node:test`)
- **TypeScript** >= 5.0
- **Зависимости**: `axios`, `cheerio`

## Лицензия

[MIT](./LICENSE)
