import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import * as kodik from '../src';

const exported: Record<string, unknown> = { ...kodik };

const ERROR_NAMES = [
    'TokenError',
    'ServiceError',
    'PostArgumentsError',
    'NoResults',
    'UnexpectedBehavior',
    'QualityNotFound',
    'AgeRestricted',
    'TooManyRequests',
    'ContentBlocked',
    'ServiceIsOverloaded',
    'DecryptionFailure',
];

type AnyError = new (message: string, options?: { cause?: unknown }) => Error & { cause?: unknown };

const errorClass = (name: string): AnyError => exported[name] as AnyError;

describe('публичный интерфейс', () => {
    test('классы, перечисления и фабрики на месте', () => {
        const expected = [
            ...ERROR_NAMES,
            'errors',
            'KodikParser',
            'Api',
            'KodikSearch',
            'KodikList',
            'Response',
            'AsyncSession',
            'OrderList',
            'SortList',
            'AnimeKind',
            'Types',
            'AnimeGenres',
            'createParser',
            'createSearch',
            'createList',
        ];
        assert.deepEqual(
            expected.filter((name) => exported[name] === undefined),
            [],
        );
    });

    test('перечисления хранят значения параметров API', () => {
        assert.deepEqual({ ...kodik.OrderList }, { ASC: 'asc', DESC: 'desc' });
        assert.deepEqual(
            { ...kodik.SortList },
            {
                YEAR: 'year',
                CREATED_AT: 'created_at',
                UPDATED_AT: 'updated_at',
                KINOPOISK_RATING: 'kinopoisk_rating',
                IMDB_RATING: 'imdb_rating',
                SHIKIMORI_RATING: 'shikimori_rating',
            },
        );
        assert.deepEqual(Object.values(kodik.AnimeKind), ['tv', 'tv13', 'tv24', 'tv48', 'movie', 'special', 'ova', 'ona', 'music']);
        assert.equal(kodik.Types.ANIME, 'anime');
        assert.equal(kodik.Types.ANIME_SERIAL, 'anime-serial');
        assert.equal(kodik.AnimeGenres.ACTION, 'Экшен');
        assert.equal(Object.keys(kodik.AnimeGenres).length, 19);
    });

    test('перечисления доступны и через класс Api', () => {
        assert.equal(kodik.Api.Order, kodik.OrderList);
        assert.equal(kodik.Api.Sort, kodik.SortList);
        assert.equal(kodik.Api.AnimeKind, kodik.AnimeKind);
        assert.equal(kodik.Api.Types, kodik.Types);
        assert.equal(kodik.Api.AnimeGenres, kodik.AnimeGenres);
    });
});

describe('ошибки пакета', () => {
    for (const name of ERROR_NAMES) {
        test(`${name} - обычная ошибка с именем своего класса`, () => {
            const error = new (errorClass(name))('что-то пошло не так');
            assert.ok(error instanceof Error);
            assert.equal(error.name, name);
            assert.equal(error.message, 'что-то пошло не так');
            assert.equal(String(error), `${name}: что-то пошло не так`);
        });
    }

    test('объект errors содержит те же классы', () => {
        const map: Record<string, unknown> = kodik.errors;
        assert.deepEqual(Object.keys(map).sort(), [...ERROR_NAMES].sort());
        for (const name of ERROR_NAMES) {
            assert.equal(map[name], exported[name]);
        }
    });

    test('у всех ошибок общий базовый класс', () => {
        const base: unknown = Object.getPrototypeOf(kodik.TokenError);
        assert.notEqual(base, Error);
        for (const name of ERROR_NAMES) {
            assert.equal(Object.getPrototypeOf(errorClass(name)), base);
        }
        assert.ok(new kodik.NoResults('пусто') instanceof (base as AnyError));
    });

    test('причина ошибки сохраняется в cause', () => {
        const cause = new Error('сеть недоступна');
        const error = new (errorClass('ServiceError'))('не получилось', { cause });
        assert.equal(error.cause, cause);
    });
});
