# AGENTS.md

Repository guide for AI coding agents working on **@aerosstube/anime-parser-kodik-ts** (`aerosstube/anime-kodik-parser`). For code-review criteria, severity rules, and GitHub PR review format, see [REVIEW.md](./REVIEW.md).

> Keep all repository-wide instructions in this file (`CLAUDE.md` and `.github/copilot-instructions.md` reference it directly) so every coding agent reads the same source of truth.

---

## 1. Architecture & Core Flows

This library is a strictly typed TypeScript parser and API client for Kodik (`kodik-api.com` and player hosts such as `kodikplayer.com`).

Public entry points (`KodikParser`, `Api`, `KodikSearch`, `KodikList`, `AsyncSession`, `Response`, and async factories `createParser`, `createSearch`, `createList`) are thin facades. All real work lives in cohesive internal classes wired once in `src/composition/CompositionRoot.ts` through constructor dependency injection.

### Layer Dependency Flow

```text
src/index.ts (public surface)
  ├── src/factories.ts            (createParser, createSearch, createList)
  ├── src/KodikParser.ts          (public parser facade)
  ├── src/fluent/                 (Api, KodikSearch, KodikList, fluent Response)
  ├── src/http/                   (AsyncSession, public Response, HttpTransport, AxiosTransport, ReplyBody)
  ├── src/composition/            (CompositionRoot - sole wiring point)
  │     ├── src/api/              (KodikApi, KodikApiClient, ApiEndpoint, ApiPayload, DirectQueries)
  │     ├── src/catalog/          (CatalogService, ResultCollector, TitleFilter, AnimeResultMapper, ResultField)
  │     └── src/player/           (PlayerService, PlayerLocator, PlayerSite, PlayerPage, PlayerScript,
  │                                UrlParams, VideoIdentity, LinksQuery, VideoLinks, LinkDecoder, LinkEncoding)
  └── shared foundation
        ├── src/core/             (Credentials, RawObject, FormParameters, ServiceChannel, AnswerReader, IdKind)
        ├── src/config/           (KodikService constants/selectors, Messages error strings)
        ├── src/errors/           (KodikError base class + 11 error subclasses + errors map)
        ├── src/enums.ts          (OrderList, SortList, AnimeKind, Types, AnimeGenres)
        └── src/types.ts          (public TypeScript interfaces and option types)
```

### Key Runtime Pipelines

1. **Catalog & API queries (`KodikParser.search`, `searchById`, `getList`, `apiRequest`, `KodikSearch`, `KodikList`, `Api`):**
   - `Credentials` validates that a non-empty token is present before any network request (`TokenError` otherwise).
   - `KodikApiClient` encodes ordered `FormParameters` as `application/x-www-form-urlencoded` and POSTs to `https://kodik-api.com/<endpoint>` via `ServiceChannel`.
   - `AnswerReader` inspects the parsed JSON body from `ReplyBody`: non-object / malformed payloads raise `UnexpectedBehavior`, API `"error"` fields map to `TokenError` (invalid/missing token) or `ServiceError`.
   - `CatalogService` drives single or paginated fetches (stopping cleanly when `next_page` is `null`), applies `TitleFilter` (`only_anime`), deduplicates across pages by `title` keeping the first seen entry (`ResultCollector`), and maps raw items through `AnimeResultMapper`.
2. **Player & Video Link Pipeline (`KodikParser.getInfo`, `translations`, `seriesCount`, `getLink`):**
   - `PlayerLocator` calls `GET https://kodik-api.com/get-player` with token and mapped external ID (`shikimori`, `kinopoisk`, `imdb`), resolving a `PlayerAddress` on whatever host Kodik returns (never hardcoding the player host for subsequent fetches).
   - `PlayerSite` loads the player HTML page (`PlayerPage` via `cheerio`) to extract `MediaLayout` (serial vs single video/movie), translations (`TranslationKind`), episode count, `UrlParams`, `VideoIdentity`, and player JS script URL (`PlayerScript`).
   - For `getLink`, `PlayerService` fetches the translation/episode page when needed, extracts the video links endpoint path from `PlayerScript`, POSTs `LinksQuery` to the player host, selects the highest available quality in `VideoLinks`, and decodes the stream folder URL via `LinkDecoder` / `LinkEncoding` (plain or Caesar-shifted Base64).
3. **HTTP Transport & `ReplyBody` (`src/http/`):**
   - `AxiosTransport` implements `HttpTransport` using axios's default JSON parsing (regardless of `Content-Type`) and wraps failures in `TransportFailure` with HTTP status and the original error intact.
   - `ReplyBody` exposes both `.value()` (parsed JSON or raw string) and `.text()` (raw string as-is, or `JSON.stringify` of parsed JSON values; JSON strings return their unquoted value).
   - `ServiceChannel` translates `TransportFailure` into `ServiceError` while preserving the original axios error in `error.cause` (including parsed JSON in `error.cause.response.data`).

---

## 2. Module Map

| Path | Responsibility |
| --- | --- |
| `src/index.ts` | Authoritative list of public exports (classes, factories, enums, error map, types) |
| `src/KodikParser.ts` | Public parser facade delegating to `CatalogService`, `PlayerService`, `DirectQueries` |
| `src/factories.ts` | Async factories `createParser`, `createSearch`, `createList` with immediate token validation |
| `src/composition/CompositionRoot.ts` | Single object-graph assembly point; swap `HttpTransport` here for custom transports |
| `src/config/KodikService.ts` | Service URLs, API parameter/field names, default limits, player HTML/JS markers |
| `src/config/Messages.ts` | Centralized Russian user-facing error messages |
| `src/errors/` | `KodikError` (with `cause` and proper stack trace), 11 error subclasses, `errors` dictionary |
| `src/http/` | `HttpTransport`, `AxiosTransport`, `ReplyBody`, `TransportFailure`, public `Response`, `AsyncSession` |
| `src/core/` | `Credentials`, `RawObject`, `FormParameters`, `IdKind`, `ServiceChannel`, `AnswerReader` |
| `src/api/` | `KodikApi` interface, `KodikApiClient`, `ApiEndpoint`, `ApiPayload`, `DirectQueries` |
| `src/catalog/` | `CatalogService`, `ResultCollector`, `TitleFilter`, `AnimeResultMapper`, `ResultField` |
| `src/player/` | `PlayerService`, `PlayerLocator`, `PlayerAddress`, `PlayerSite`, `PlayerPage`, `PlayerScript`, `MediaLayout`, `TranslationKind`, `UrlParams`, `VideoIdentity`, `LinksQuery`, `VideoLinks`, `LinkEncoding`, `LinkDecoder` |
| `src/fluent/` | `Api`, `KodikSearch`, `KodikList`, fluent `Response` (`execute_async`, unsupported sync `execute`) |
| `src/types.ts`, `src/enums.ts` | Public interfaces (`AnimeResult`, `Translation`, `AnimeInfo`, `SearchResponse`, etc.) and enums |
| `src/example.ts` | Live smoke script (`npm run test:live` / `npm run example`) |
| `test/` | Offline `node:test` suite (162 tests across 9 files) + `test/support/fake-kodik.ts`, `kodik-data.ts`, `setup.ts` |

---

## 3. Critical Invariants (NEVER VIOLATE)

1. **Token is strictly mandatory (no public auto-token scraping):**
   - Never reintroduce `getToken` or `KodikParser.getToken`. Kodik rejects scraped public tokens with `401`.
   - Missing, `null`, or empty tokens must fail with `TokenError` before any HTTP request is dispatched.
2. **HTTP body & error `cause` contract:**
   - Valid JSON bodies are parsed regardless of `Content-Type`; non-JSON bodies remain strings.
   - `ServiceError.cause` (and errors rethrown by `AsyncSession`) must keep the underlying axios error with parsed JSON in `response.data`.
   - `Response.text` from `AsyncSession.get`/`post` must return raw strings as-is and `JSON.stringify` of parsed JSON values (or the unquoted string if the JSON value itself is a string).
3. **Public API & Russian error messages:**
   - Do not break exported names, method signatures, enum values, or error class names in `src/index.ts`.
   - Keep Russian error texts in `src/config/Messages.ts` stable; all 11 error classes must inherit from `KodikError` (`Error`).
   - Do not remove the compatibility parameter `use_lxml` from `KodikParser`'s constructor signature without a major version bump.
4. **Dynamic player host & safe parsing:**
   - Always route player page, translation page, script, and links requests to the host returned by `/get-player` (`PlayerAddress`), not a hardcoded domain.
   - Malformed API responses (HTML, empty body, `null`), missing player script tags, missing signatures, or undecodable links must throw package errors (`UnexpectedBehavior`, `DecryptionFailure`, `NoResults`, `ServiceError`), never unhandled `TypeError`s.
5. **Offline, deterministic, secret-free tests:**
   - `npm test` must run 100% offline with zero live network calls via `FakeKodik` (`test/support/fake-kodik.ts`), asserting `unanswered === []` after every test.
   - Never commit real Kodik API tokens, personal IP addresses, real country codes, or raw recorded Kodik HTML/JSON dumps into `test/` or docs (only fictional data like `TOKEN = 'test-token'`, `203.0.113.7`, `country = "XX"`).
6. **Clean npm package surface:**
   - Keep `package.json` `"files"` strictly limited to `dist/`, `README.md`, `README.ru.md`, and `LICENSE`. Verify with `npm pack --dry-run` before publishing.
   - Keep `README.md` (English) and `README.ru.md` (Russian) in sync whenever public API, commands, or requirements change.

---

## 4. Standard Build, Test & Verification Commands

Run these before opening or updating any PR:

```bash
# 1. File line-limit check (every file in src/, test/, scripts/ must be <= 500 lines)
./scripts/check-file-lines.sh

# 2. Clean build (TypeScript -> dist/, must exit 0 with 0 errors)
npm run clean && npm run build

# 3. Typecheck tests + run full offline suite (162 tests, Node.js >= 18)
npm test

# 4. Verify npm tarball contents (no src/, test/, docs/internal leaks)
npm pack --dry-run

# 5. Optional live smoke check against real Kodik (run sparingly, requires valid token in src/example.ts)
npm run test:live
```

---

## 5. Git, PR, Review & Release Conventions

- **Hard 500-line-per-file limit:** Every code file in `src/`, `test/`, and `scripts/` (`*.ts`, `*.js`, `*.sh`) must stay at or below 500 lines; verify with `./scripts/check-file-lines.sh` (also enforced in CI).
- Follow **Conventional Commits** (`<type>(<optional-scope>): <description>`, e.g. `feat(player): ...`, `fix(http): ...`, `test: ...`, `docs: ...`) for commit messages and PR titles, and use `<type>/<short-kebab-description>` for branch names. Enable local hooks once with `git config core.hooksPath .githooks`; CI enforces both rules via `.github/workflows/conventions.yml` and `scripts/check-git-conventions.sh`.
- Protected branch (`Protect master` requiring PR review, CODEOWNERS, resolved threads, and passing `check` + `conventions` status checks) and version tags (`Protect version tags` for `refs/tags/v*`) are enforced via GitHub Rulesets.
- Prefer small, logically grouped commits (one per subsystem, feature, test suite, docs, or release bump) rather than one giant commit.
- Structure PR descriptions per `.github/PULL_REQUEST_TEMPLATE.md` (`Closes #`, `Problem`, `Change`, `Three bug questions` + `Prevention` for bugs, concrete `Verification` evidence with numbers, and collapsible `## Details` for long breakdowns).
- Perform in-house code review against [REVIEW.md](./REVIEW.md) (no external SaaS review bots like CodeRabbit) and publish the structured **Code Review Summary** and inline comments directly onto the GitHub PR via `gh`.
- Never commit `dist/`, `node_modules/`, `.env`, `*.tgz`, `.DS_Store`, or AI co-author trailers (`Co-Authored-By`, `Generated with ...`, bot emojis).
- For npm releases: update version in `package.json` and `package-lock.json`, update migration notes in `README.md` and `README.ru.md` if applicable, verify `npm run clean && npm run build && npm test && npm pack --dry-run`, publish via `npm publish`, and create matching git tag + GitHub Release (`vX.Y.Z`).
