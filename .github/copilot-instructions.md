# anime-kodik-parser - Copilot Instructions

Follow `AGENTS.md` at the repository root as the authoritative architecture guide, module map, invariants, and verification workflow. Follow `REVIEW.md` for code-review criteria and PR review format.

## Repository Map
- `src/index.ts`, `src/KodikParser.ts`, `src/factories.ts`, `src/fluent/`, `src/http/` - Public facades, factories, fluent query builders, and HTTP transport (`HttpTransport`, `AxiosTransport`, `ReplyBody`, `AsyncSession`, `Response`).
- `src/composition/CompositionRoot.ts` - Sole wiring point for internal services and `HttpTransport`.
- `src/config/`, `src/errors/`, `src/core/`, `src/enums.ts`, `src/types.ts` - Configuration constants, Russian error messages, `KodikError` hierarchy, token/form/payload/channel primitives, enums, and public TypeScript types.
- `src/api/`, `src/catalog/`, `src/player/` - Kodik API client, catalog search/pagination/deduplication/mapping, and player HTML/JS parsing plus video link decoding.
- `test/` - Offline `node:test` suite backed by `test/support/fake-kodik.ts` and fictional fixtures in `test/support/kodik-data.ts`.

## Non-Negotiable Rules
- Never reintroduce automatic public token scraping (`getToken` / `KodikParser.getToken`); missing/empty tokens must fail with `TokenError` before any HTTP call.
- Preserve JSON parsing in `AxiosTransport`, `ReplyBody`, `Response.text`, and `error.cause.response.data`.
- Route player requests to the dynamic host returned by `/get-player` and turn malformed HTML/JS/API responses into package errors rather than unhandled `TypeError`s.
- Keep `npm test` 100% offline with zero live network calls, real tokens, or user IPs.
- Keep `README.md` (English) and `README.ru.md` (Russian) in sync and verify `npm run clean && npm run build && npm test && npm pack --dry-run`.
- Follow Conventional Commits, format PRs per `.github/PULL_REQUEST_TEMPLATE.md`, and run in-house reviews per `REVIEW.md` without external SaaS review bots or AI co-author trailers.
