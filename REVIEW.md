# REVIEW.md

Code review policy, technical checklist, and GitHub PR review format for **@aerosstube/anime-parser-kodik-ts** (`aerosstube/anime-kodik-parser`).

## In-House Review Policy (No External SaaS Bots)

This repository does **not** use external SaaS review bots (such as CodeRabbit, Greptile, or third-party cloud review apps). All pull request reviews are performed directly using the maintainer's review workflow following this guide and published onto the GitHub PR via `gh`:

1. A single updatable top-level **Code Review Summary** comment on the PR (`<!-- review-summary -->`).
2. Line-anchored **inline review comments** on specific diff lines whenever actionable findings exist.

Keep all PR descriptions, review summaries, and inline comments clean - no external SaaS banners, no marketing footers, and no AI co-author trailers.

## Review Process

1. Inspect the full PR diff against `master`, reading surrounding context in modified files rather than isolated hunks.
2. Verify PR structure and evidence against `.github/PULL_REQUEST_TEMPLATE.md`:
   - `Problem` states concrete symptoms, root cause, or baseline measurements.
   - `Change` explains per-module changes and preserved invariants.
   - Bug fixes and regressions answer the **Three bug questions** (why it happened, why tests/checks/review missed it, where else it occurs) and document **Prevention** when applicable.
   - `Verification` includes real proof (`npm run clean && npm run build`, `npm test` test counts, `npm pack --dry-run`, and live smoke checks when network/parsing behavior changed) - never bare "Tests pass".
3. Audit every technical category in Sections 1-5 below against the source code, types, and test results.
4. Classify each finding by severity:
   - **Blocker** - Broken build/types, broken public API contract, leaked credentials/PII, unhandled crash on common Kodik responses, or broken npm package layout. Must be fixed before merge.
   - **Major** - Behavioral regression against Kodik API/player flow, incorrect `ReplyBody`/`error.cause` handling, broken pagination/deduplication, missing error mapping, or untested critical behavior. Should be fixed before merge.
   - **Minor** - Edge-case gap, maintainability issue, minor docs mismatch between `README.md` and `README.ru.md`, or weak test assertion.
   - **Nit** - Pure naming or style suggestion (non-blocking).
5. Post inline comments on exact diff lines (`POST /repos/aerosstube/anime-kodik-parser/pulls/<N>/reviews` with `event: "COMMENT"`) and update/create the single structured top-level summary comment.
6. **Resolution loop:** Every `Blocker` and `Major` finding must be fixed (or explicitly answered with rationale on its GitHub thread). After fixes are pushed, independently re-verify each open thread, reply with `✅ Addressed in commit <sha7>`, mark resolved threads via GraphQL, and update the summary comment confirming `0` unresolved blockers/majors before merge.

## GitHub PR Review Comment Format

### 1. Top-Level Summary Comment Template

```markdown
<!-- review-summary -->
## Code Review Summary

**Verdict:** `APPROVED` | `CHANGES REQUESTED` · **Merge Risk:** **🟢 Low** | **🟡 Moderate** | **🔴 High** · **Reviewed Commit:** `<sha7>` · **Unresolved Findings:** `<N>`

| Review Check | Status | Commit | Notes |
| :--- | :--- | :--- | :--- |
| Public API & Correctness Review | Passed / Findings | `<sha7>` | ... |
| HTTP, Parsing & Security Review | Passed / Findings | `<sha7>` | ... |
| Architecture & Maintainability Review | Passed / Findings | `<sha7>` | ... |
| Tests, Docs & Package Hygiene | Passed / Warnings | `<sha7>` | ... |
```

Include collapsible `<details>` blocks with `<dl><dd>` for **Architecture & Security risk**, **Walkthrough**, **Pre-merge checks**, and **Findings** (grouping by `Blocker` / `Major` / `Minor` / `Nit` with direct links to `#discussion_r<id>`).

### 2. Inline Diff Comment Template

Post inline findings via GitHub Pull Request Review API (`event: "COMMENT"`, `side: "RIGHT"`):

```markdown
🟠 **Major** | `<Category>` | **Quick win**

**<Short title>**

<Concrete failure scenario referencing exact symbols and line range.>

**Proposed fix:** <Minimal concrete change or GitHub `suggestion` block.>
```

## 1. Public API, Contract & Backwards Compatibility

- **Exports (`src/index.ts`):** All documented classes, factories (`createParser`, `createSearch`, `createList`), enums (`OrderList`, `SortList`, `AnimeKind`, `Types`, `AnimeGenres`), 11 error classes, `errors` map, and 8 TypeScript types remain exported with compatible signatures.
- **Mandatory token invariant:** `getToken` / `KodikParser.getToken` must not exist; missing, `null`, or empty tokens fail with `TokenError` before any network call across factories, `KodikParser`, `Api`, `KodikSearch`, and `KodikList`.
- **Error hierarchy & messages:** All errors extend `KodikError`, preserve `error.name`, `error.cause`, and Russian error texts in `src/config/Messages.ts`.
- **Fluent API:** `KodikSearch`, `KodikList`, and `Api` return `this` on chaining methods, support `execute_async(return_json?)`, throw `Error` on synchronous `execute()`, and do not mutate caller option objects.

## 2. HTTP Transport, `ReplyBody` & Error Propagation

- **JSON parsing rule:** `AxiosTransport` keeps JSON auto-parsing active regardless of `Content-Type`; non-JSON responses remain strings.
- **`ReplyBody` semantics:** `.value()` returns parsed JSON or raw string; `.text()` returns raw string as-is, `JSON.stringify(value)` for parsed JSON objects/arrays/numbers/booleans/null, and the unquoted string when the parsed JSON value is itself a string.
- **Error `cause`:** `ServiceChannel` wraps transport failures in `ServiceError` while retaining the original axios error in `error.cause` (with parsed JSON in `error.cause.response.data`). `AsyncSession` rethrows the underlying axios error with `response.data` intact.
- **Answer validation:** `AnswerReader` handles non-object JSON (`null`, primitives, arrays), empty strings, and HTML error pages cleanly by throwing `UnexpectedBehavior` instead of raw `TypeError`.

## 3. Player Parsing, Link Decryption & Security Boundaries

- **Dynamic player host:** `PlayerAddress` and `PlayerSite` must send all page, translation, script, and links requests to the host returned by `/get-player` (no hardcoded `kodikplayer.com` override).
- **HTML & JS extraction safety:** `PlayerPage` and `PlayerScript` validate missing DOM elements, missing `urlParams`, missing `vInfo`, missing script tags, and missing POST endpoints, throwing `UnexpectedBehavior` before making follow-up requests.
- **Link decoding:** `LinkDecoder` and `VideoLinks` select the highest numeric quality, decode plain and shifted-Base64 links reliably, strip the filename to the stream folder URL as specified, and throw `DecryptionFailure` / `UnexpectedBehavior` on invalid payloads instead of silent empty strings.
- **No secrets or PII:** Never commit real tokens into `test/` or docs, never commit user IPs or real Kodik captures into the repository, and never introduce SSRF/unsafe `eval`/dynamic code execution when parsing player scripts.

## 4. Catalog Queries, Pagination & Deduplication

- **Request encoding:** Form bodies use `application/x-www-form-urlencoded` with deterministic key ordering (`token` first, then filters/parameters).
- **Pagination:** `getList` follows `next_page` cursors cleanly, stops immediately when `next_page` is `null` or `pages_to_parse <= 0`, and returns `[items, nextCursor]`.
- **Deduplication & filtering:** `ResultCollector` removes duplicate entries by `title` across all fetched pages keeping the first occurrence; `only_anime` keeps only `anime` and `anime-serial`; empty `search`/`searchById`/`apiRequest` results throw `NoResults`, whereas empty `getList` returns `[[], null]`.
- **Field mapping:** `AnimeResultMapper` maps missing optional fields to `null` and places remaining non-service fields into `additional_data` without leaking hidden/service keys.

## 5. Offline Test Suite, Build & npm Package Hygiene

- **Zero live network calls in `npm test`:** All tests under `test/` run through `FakeKodik` (`test/support/fake-kodik.ts`) with `useFakeKodik()`, asserting zero unanswered requests and running deterministically offline.
- **Regression coverage:** Every behavioral change or bug fix adds targeted tests in `test/` verified against broken/reverted code.
- **Build & types:** `./scripts/check-file-lines.sh` (all files `<= 500` lines), `npm run clean && npm run build`, and `npm test` (`tsc -p test` + `node:test`) pass with 0 errors and 0 skipped/failing tests.
- **Package & docs:** `npm pack --dry-run` includes only `dist/`, `README.md`, `README.ru.md`, and `LICENSE` (no `src/`, `test/`, `scripts/`, `.githooks/`, `AGENTS.md`, `REVIEW.md`, or `.github/`). `README.md` and `README.ru.md` stay mirrored and accurate.
- **Repository hygiene:** Branch name, commits, and PR title satisfy `scripts/check-git-conventions.sh` (Conventional Commits v1.0.0), clean diff scoped strictly to the PR, no committed `dist/` or `.tgz` artifacts, and zero AI co-author trailers.
