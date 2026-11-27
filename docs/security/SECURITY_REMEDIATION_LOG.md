# Security remediation log

Branch `security/cloudflare-audit`. All fixes are local and uncommitted until the owner approves; nothing was deployed.

| # | Finding | Severity | Fix | Evidence | Independent check |
|---|---|---|---|---|---|
| 1 | Deal text can close the JSON-LD script tag (stored XSS) | Medium | `serializeJsonLd` escapes `<` and U+2028/2029 (`src/lib/json-ld.ts`, used in `src/app/deal/[slug]/page.tsx`) | Unit test: no raw `<`, data unchanged | Reviewer agent confirmed escaping is complete and no other inline JSON exists |
| 2 | Internal error text returned on failures | Medium | Fixed message plus request id (`src/server/http.ts`) | Unit test with a fake database error | Reviewer OK |
| 3 | Rate limits keyed on a forgeable header | Medium | One shared helper `src/server/client-ip.ts` (trusted last entry, ports/brackets handled, range checks) used at all call sites; `TRUSTED_PROXY_HOPS` added to `.env.example` | Unit tests incl. forged first entry, ports, brackets | Reviewer found two edge cases (ports, octet range); both fixed |
| 4 | Editors could rewrite the merchant directory | Medium | Non-GET needs `merchant:manage` | Source-check test + permission test | Reviewer OK |
| 5 | Editors could delete categories and re-point deals | Medium | `category:manage`, transaction, audit row | Source-check test | Reviewer confirmed valid Prisma use |
| 6 | Editors could ingest/scan in the scraper | Low | `operations:read` for ingest and scan; limit/offset clamped | Source-check test | Reviewer OK |
| 7 | Editors could read affiliate earnings / spend Cuelinks quota | Low | GET needs `operations:read`, POST needs `affiliate:manage`; Cuelinks admin page needs `operations:read` | Source-check test | Reviewer flagged POST gap; fixed |
| 8 | Publishing kill switch: no origin check, editors could switch it off | Low | Origin check, bounded body, audit event, switching OFF needs `operations:read` | Source-check test | Reviewer OK |
| 9 | YouTube review changes ignored the deal in the URL | Low | `dealId` in every where clause, reorder capped | Source-check test | Reviewer confirmed valid Prisma where |
| 10 | View/share counters on unpublished deals, unlimited shares | Low | `publicWhere` on both lookups; per-address share throttle | Local probe: unknown deal returns 404 for both; source-check test | Reviewer OK |
| 11 | Suspended members could change name/picture | Low | `assertNotSuspended` in all three identity writes | Source-check test | Reviewer OK |
| 12 | Chunked uploads skipped the size check | Low | `assertDeclaredUploadSize` (411 without `Content-Length`) | Local probe: anonymous upload gets 401 first; tsc | Reviewer OK; asks to test an avatar upload on staging |
| 13 | Avatar path accepted any image format | Low | Allowlist jpeg/png/webp before processing | tsc | Reviewer OK |
| 14 | `affiliateHosts` accepted any text | Low | Host-name regex, max 100 | Unit test (`com` rejected, real hosts accepted) | Reviewer found punycode TLD and size limit issues; fixed |
| 15 | Shallow log redaction, raw errors logged | Low | Wildcard redact paths; name-only logging in sign-in and next-auth | Reviewer verified path syntax for pino | Reviewer OK |
| 16 | Admin links from third-party data | Low | `safeHttpsHref` on three links | Unit test | Reviewer OK |
| 17 | Weak default password in an import script | Low | Fallback removed; script requires `DATABASE_URL` | Read | n/a |
| 18 | CSP absent | Medium | Full policy added as **Report-Only** (does not block); enforcement held | Local probe shows both headers; test | n/a |
| 19 | Loose localhost origin check | Low | Exact host match | tsc | Reviewer OK |

Not fixed (held or needs the owner): see `HOLD_FOR_OWNER_APPROVAL.md`.

## Test evidence
- `tests/security-regression.test.ts`: 10 tests, all pass. `tests/admin-ip-proxy.test.ts`: passes.
- Full existing suite run serially: the same 18 failures as before this work (17 need `DATABASE_URL`/`REDIS_URL` that this machine's test environment lacks; 1 is the brand-colour test that fails because new CSS uses plain colour codes). No new failure was introduced (one new failure caused by a CSS variable was found and fixed during this work).
- Route-level authorization is checked only by source-pattern tests plus reviewer reading. **No automated test logs in as an EDITOR and calls the routes.** That needs a database; see the checklist.
- The Cloudflare skill's JSON validators could not run on Windows (they need no-follow file opening that this platform lacks). `findings.json` was checked against the schema's required and allowed fields with a small script instead.

## Round 2 (items 1 to 11 of the approval list)

| Item | Fix | Evidence | Independent review |
|---|---|---|---|
| Login lockout | Per-address (IPv6 /64) total limit; per email+address and per-email counters bumped before the check and cleared on a correct password; global counters and sign-up global cap removed; expired counter rows cleaned | `tests/login-throttle.test.ts` (4 database tests, also run as a DML-only database user) | Two reviews; fixed: counter order, IPv6 /64, row growth |
| Guest names | `looksLikeStaffName` (homoglyphs, digits, zero-width, accents, spaced letters, whole-word); "Guest" tag on every web comment | Security regression test | Two reviews; fixed: "Admin1", accents, zero-width |
| Click throttle | `normalizeClickChannel`, `shouldRecordClick`; redirect unaffected; subId carries the normalised channel | Security regression test; `tests/affiliate.test.ts` passes | Review OK |
| Telegram | `TELEGRAM_CALLBACK_SECRET`, stored pending record, conditional update, REJECT/HOLD/REVERIFY close the offer, no reopening of used records, future timestamps refused | `tests/telegram-approval-hardening.test.ts` (5), existing Agent 1 tests (12) | Two reviews; fixed: reopen race, rejection |
| Image deadline | 30 s total (lookup, redirects, body) | Security regression test | Review OK |
| Redirect allowlist | Forwarded addresses in any parameter/path/encoding layer must be allowed stores; control characters and odd schemes refused | Security regression test (20 assertions) | Two reviews; fixed: tab, double-encoding, unknown parameter names |
| CSP | `CSP_MODE=enforce` | Local production build, 3 pages, 0 violations; unit test | Review OK; found `upgrade-insecure-requests` breaks plain-http runs (removed) |
| Network check | Staff-only `/api/admin/network-check` (ADMIN and above) | Source-check test | Review OK |
| Brand-colour rule | 15 files moved to official colour tokens (automatic nearest-colour mapping), small muted text darkened one step | `tests/design-tokens.test.ts` passes; build and lint pass | Review OK (minor contrast note applied) |
| Existing test updated | `tests/community-submissions.test.ts` now expects a pasted `http://` link to be upgraded to https (an earlier requested behaviour), not refused | Passes | n/a |

## Final regression (this PC, disposable MariaDB, DML-only user, all test flags on)
204 passed, 7 failed, 1 skipped, of 212. The 7 failures are the queue/worker/scheduler tests (`Missing or invalid environment variables: REDIS_URL`; Redis is not installed here); the skipped test needs Docker Postgres/Redis. **These 8 are UNVERIFIED on this machine.** Lint, type check and production build pass. The client bundle contains none of the 35 secret-sized values checked from `.env`, `staging/env` and the local test password, and no source maps.

## Round 3 (launch hardening)
| Item | What was done | Evidence |
|---|---|---|
| Login | Attack mode keeps addresses that signed in during the last 30 days working; progressive delay; security log lines for attack mode and sign-in after many failures | 7 database tests (`tests/login-throttle.test.ts`) |
| Proxy | Secret-guarded probe `/api/health/network`; shared admin address rule moved to `src/server/ip-allow.ts` | Real staging responses in `HOSTINGER_PROXY_VALIDATION.md`; unit tests |
| CSP | Enforcing policy deployed to staging through a packaged `csp-mode.txt` (upload tools skip env files) | Staging response header; 7 pages clean; Google and Apple sign-in start |
| Roles | Route-level tests with real sessions for EDITOR, ADMIN, SUPER_ADMIN | `tests/admin-roles-routes.test.ts` (3 pass; needs `--experimental-test-module-mocks`, self-skips otherwise) |
| Backup | Real dump and restore into an isolated database, 12 checks | `BACKUP_RESTORE_PROCEDURE.md` |
| Forum and web | Blog link removed from the header; Google button hidden inside the mobile app's web view (Google blocks embedded sign-in); avatars, OP badge, collapse and share on comments | lint, type check, community tests |

Final run: 211 passed, 7 failed (need Redis), 1 skipped, of 219.

## 27 Nov 2026 hardening pass (branch `security/hardening-2026-11`, local; nothing pushed or deployed)
Checkpoint tag `security-checkpoint-2026-11-27` marks the state before these changes. Every row: file, previous issue, change, reason, test, result.

| # | File(s) | Previous issue | Change and reason | Test and result |
|---|---|---|---|---|
| 1 | `src/app/api/v1/mobile/auth/web-session/route.ts`, new `src/server/customer/safe-path.ts` | The app-to-web bridge minted a 30-day session (`remember: true`) from a 1-hour app token. The web session is a stateless cookie, so signing out of the app could not end it, and Google/Apple sign-ins on the website only get 24 hours. No limiter. Redirect check lived inline. | Session is now 24 hours (`remember: false`), 60 requests per 15 minutes per address, redirect target checked by `safeLocalPath` (single leading `/`, no `//`, no backslash, no `..`). Review notes: the token travels in a header (never in the address), a cross-site page cannot add that header, only `mdt_` access tokens are accepted, disabled accounts are refused when the session is read. | `tests/security-priority-fixes.test.ts`: redirect cases (11 inputs) pass. **Not tested end to end** with a real app token (needs the app and a database sign-in). |
| 2 | `src/app/api/v1/deals/[slug]/comments/route.ts`, `tests/public-comments.integration.test.ts` | `Access-Control-Allow-Origin: *` (and a preflight that approved every site); no origin check on POST; a new Redis connection on every comment. | CORS headers and the OPTIONS handler removed (same-origin only), `assertSameOrigin` on POST, shared Redis client (`getSharedRedis`) with a 503 when the counter is unavailable (fails closed). | `tests/security-priority-fixes.test.ts` (no OPTIONS export, foreign origin 403 with no CORS header, missing Origin 403): pass. The DB-backed integration test was updated but still self-skips here (needs the Docker PostgreSQL/Redis profile). |
| 3 | `src/app/api/health/ready/route.ts`, `scripts/smoke.mjs` | Public readiness listed which dependency (database, Redis) was up. | Public answer is `{status}` only; the breakdown and request id need the operator secret (`x-cron-secret`, same as `/api/health/network`). Smoke script updated to send it. | `tests/security-priority-fixes.test.ts` pass. `scripts/smoke.mjs` **not run** (needs a production build and server). |
| 4 | `src/app/api/v1/deals/[slug]/view/route.ts` | Anonymous view counter had only a cookie to stop repeats; a script ignoring cookies could inflate counts. | Per-address throttle, 120 per minute. | Covered by the route classification test (`tests/route-security.test.ts`). |
| 5 | `scripts/security/route-scan.mjs`, `route-inventory.mjs`, `tests/route-security.test.ts`, `tests/route-anonymous-access.test.ts`, `docs/security/API_SECURITY_INVENTORY.md` | Inventory was 28 lines for 138 routes and had no tests. | Inventory regenerated from source (`npm run security:inventory`). Tests fail when an unguarded route is not classified, a write has no origin check (or a proven alternative), or an anonymous write has no limiter. A second test calls every staff, moderator and member handler anonymously (138 route files, 141 handlers) and from a foreign origin. | `npm run test:security` 27 of 27 pass; `npm run test:routes` 2 of 2 pass (needs `--experimental-test-module-mocks`; self-skips otherwise). |
| 6 | `src/config/startup-check.ts`, `src/instrumentation.ts`, `src/config/env-schema.ts` | Configuration was only checked on first use, so a bad production setting showed up as errors on the first sign-in. A malformed URL made the schema throw a bare `TypeError`, hiding which variable was wrong. | `register()` checks the environment when the server starts and logs variable names only (never values); it never stops the server. Malformed URLs are now ordinary validation failures. | `tests/startup-check.test.ts` 4 pass; `tests/env.test.ts` pass. |
| 7 | `.env.example` | 38 variables read by the code were not documented. | Added as commented placeholders (the file is copied to `.env` by `npm run env:setup`, so they stay inactive). | `tests/security-regression.test.ts` pass. |
| 8 | `src/server/security/csp.ts`, `src/proxy.ts`, `src/components/analytics/GoogleTagManager.tsx`, `src/app/api/v1/csp-report/route.ts` | The enforced CSP allows `'unsafe-inline'` scripts. | Nonce policy with `'strict-dynamic'`, **report-only and off by default** (`CSP_NONCE_MODE=report-only`). Proxy keeps its admin address rule unchanged and adds the nonce for page requests. Violation reports go to a size-limited, throttled endpoint that logs sanitized fields. | `tests/csp-nonce.test.ts` 6 pass (unique nonces, no unsafe-inline, every host in today's policy is kept, admin rule unchanged, API untouched, report endpoint limits). Not tried in a browser against the live pages yet. |
| 9 | `src/features/deals/bank-offer-drafts.ts` (new), `BankOffersEditor.tsx`, `tests/bank-offers.test.ts`, `Bank*.tsx` | `npm test` failed on `bank-offers` (the test imported a React file under the server condition) and three admin files used literal colors. | Pure functions moved to a plain module; colors replaced by design tokens. | `bank-offers` 5 pass. The design-token test still fails on `src/app/globals.css` (see test results). |
| 10 | `docs/security/sql/least-privilege-mariadb.sql`, `rollback-least-privilege-mariadb.sql` | Runtime database user probably has structure rights (not verified). | Scripts written for review. **Not executed anywhere.** | Not runnable here: the local database account cannot create users. The 13 Nov DML-only run (211 pass) remains the only evidence. |

### Test results, 27 Nov 2026
- Type check and ESLint (zero warnings allowed): clean after every change.
- Full suite on the disposable `metadeals_test` database (migrated to the latest migration, 33 of 33) with the database flags on: 308 tests, 298 pass, 9 fail, 1 skipped. Failures: five queue, worker and scheduler tests and `m12.1-security-hardening.test.ts` (all need a Redis server, `REDIS_URL` is not set here); `bank-offers` (fixed in row 9); the design-token test (`src/app/globals.css` has literal colors from the new-deals toast and offer pop-up added on 22 to 26 Nov; not a security issue, not fixed here).
- Production build, in an isolated copy (a temporary git worktree of the committed branch, with placeholder environment values, deleted afterwards): compiled in 49 s, 39 static pages generated, no TypeScript errors, 0 source map files. The client bundle (254 files in `.next/static`) contains no secret value, no connection string and no key pattern; one admin page mentions the variable *name* `CUELINKS_API_KEY` in help text. In this build the home page and the deal, community and account pages are server-rendered on demand (they are already per-request), so the nonce policy would only affect the few static pages (privacy, terms, cookies and similar). `scripts/smoke.mjs` was not run.
- The CI workflow runs the dependency audit, type generation, schema checks and lint only. It runs no tests and no build, so none of the security tests above gate a merge. A ready-to-use CI step is in `PRODUCTION_SECURITY_CHECKLIST.md`.
