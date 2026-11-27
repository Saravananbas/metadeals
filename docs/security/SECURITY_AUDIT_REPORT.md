# MetaDeals4U security audit report

Date: 13 November 2026. Branch `security/cloudflare-audit` (base `cf0288f`). Full machine-readable records: `~/security-audit-skill/MetaDeals4U/run-1/` (`findings.json`, `FINDINGS-DETAIL.md`, `NEEDS-VALIDATION.md`, `coverage-ledger.json`, `architecture.md`).

## Overall assessment
No critical or high-severity vulnerability was confirmed. Seventeen medium and low issues were confirmed; most are now fixed in the working tree (not committed or deployed). The strongest areas are staff authentication (argon2id, mandatory TOTP with replay protection, hashed recovery codes, server-side 60-minute inactivity timeout, hashed session tokens, `__Host-` cookies), customer data isolation (ownership is part of every database query; public responses expose only handles), and the SSRF defences in the Node product fetcher (https only, allowlist per hop, resolved address pinned, private ranges blocked). **This is a statement about what the reviewers found. It is not proof that the application is secure.**

## How the audit was done and its limits
- Method: Cloudflare's security-audit workflow read from the installed skill and followed by hand: 4 reconnaissance agents, 6 hunters, 4 fresh verifiers, then fixes and an independent review of the fixes.
- **All findings come from reading source.** There is no OS-enforced sandbox on this Windows host, so no target code was executed for validation. A few anonymous requests were sent to the owner's own local dev server.
- **Not examined in depth:** `python-extractor/` internals, one-off `scripts/`, BullMQ workers and scraper connectors, the mobile API shape.
- **Unverified (outside the repository):** Hostinger proxy behaviour for `x-forwarded-for`, database user privileges, production environment values, backups and restore.
- **Not tested end to end:** User A versus User B and EDITOR versus ADMIN were checked by reading code and by source-pattern tests, not by logging in as each user. Row-level security does not exist on MariaDB, so isolation is application-level only.
- The Cloudflare JSON validators cannot run on Windows; structure was checked with a script.

## Confirmed findings
| Severity | Finding | Status |
|---|---|---|
| Medium | Deal text can close the JSON-LD script tag on the public deal page | Fixed |
| Medium | Internal error text returned to callers on failures | Fixed |
| Medium | Rate limits keyed on a forgeable address header | Fixed |
| Medium | Editors could rewrite the merchant directory and push merchants live | Fixed |
| Medium | Editors could delete categories and silently re-point deals | Fixed |
| Medium | Content Security Policy does not restrict scripts | Enforce mode implemented and checked locally; staging validation pending |
| Low | Editors could ingest/scan in the scraper | Fixed |
| Low | Editors could read affiliate earnings | Fixed |
| Low | Publishing kill switch lacked origin check; editors could switch it off | Fixed |
| Low | YouTube review changes ignored the deal in the URL | Fixed |
| Low | View/share counters on unpublished deals, unlimited shares | Fixed |
| Low | Suspended members could change name and picture | Fixed |
| Low | Upload size check skipped for chunked bodies | Fixed |
| Low | `affiliateHosts` accepted any text; affiliate network links could forward anywhere | Fixed; wrap-mode check on staging pending |
| Low | Shallow log redaction | Fixed |
| Low | Weak default password in an import script | Fixed |
| Low | Customer login lockout by anyone | Fixed (distributed residual risk documented) |
| Low | Guest comment name spoofing | Fixed |
| Low | `/go` click rows have no throttle | Fixed; staging attribution check pending |
| Low | Telegram approval callback trusts unsigned fields | Fixed (feature unused today) |
| Low | Image download has no total deadline | Fixed |

## Needs validation (no severity)
Hostinger forwarding of `x-forwarded-for`; Python extractor DNS rebinding (not deployed on Hostinger); SVG handling in the image library; submission image route headers; whether `ADMIN_ALLOWED_IPS` is set in production.

## Secrets
Tracked files and the 36-commit history were scanned for key patterns and secret-like file names: none found. `.env`, `.env.*`, `staging/`, `.local/` and key files are ignored. `.env.example` contains only placeholders. `NEXT_PUBLIC_` variables are `APP_URL` and `APP_ENV` only. The local production build's client bundle (`.next/static`, 145 files, no source maps) was checked for 35 secret-sized values from `.env` and `staging/env`: none appeared except a public Cuelinks API base URL, which is not a secret. A bundle built on Hostinger was not checked. Dependency check: `npm audit` reported 0 vulnerabilities at all severities.

## Production blockers
Not production-ready until: the owner items in `HOLD_FOR_OWNER_APPROVAL.md` are done (least-privilege database user, `ADMIN_ALLOWED_IPS`, Remote MySQL rules removed, staging password changed, deletion and retention decided) and the staging checks (CSP enforcement, proxy behaviour, wrap-mode affiliate links) pass; the admin lock and an avatar upload are tested on staging; EDITOR/ADMIN/customer isolation is tested with real sessions against a disposable database; and backup restore is verified. Deployment is not approved by this report.

## Release gate execution, 13 Nov 2026
See `RELEASE_GATE_EXECUTION_2026-11-13.md`: 7 Redis-dependent tests now pass (17 of 17 in their files); 1 Postgres-only test still not run; staging sign-in, role, isolation and Hostinger backup tests remain owner-dependent; WordPress production site investigated (plan only). Production: not approved.

## Staging readiness run, 13 Nov 2026 (second pass)
See `PRODUCTION_LAUNCH_TRACKER.md` (new 12-item list), `OWNER_APPROVAL_ITEMS_2026-11-13.md`, `../NATIVE_API_READINESS.md`. Summary: six migrations rehearsed locally (pass); staging backup, restore test and migration BLOCKED (stored staging credentials refused); secrets scan clean; full suite 228 tests, 227 pass, 1 skipped; production build, type check and lint pass; responsive emulation 360 to 1440 px clean. Recommendation: STAGING MIGRATION READY. Not production-ready.

## Re-audit, 27 Nov 2026 (read-only audit, then the approved hardening pass on branch `security/hardening-2026-11`)
Method: source reading, local checks, a pattern scan of all 101 commits, and read-only requests to the owner's own production and staging sites (headers, three admin API calls without sign-in, one preflight request). No exploit was run, no data was changed, no production or staging setting was touched. Not installed, so not run: Gitleaks, Semgrep, Trivy (installation awaits the owner's approval).

**Result: no critical and no confirmed exploitable high-severity finding.** Production sends the enforced CSP, HSTS, frame denial, nosniff, referrer and permissions policies; `/.env` answers 403, source maps answer 404, admin APIs answer 401 without a session.

| ID | Severity | Finding | Status |
|---|---|---|---|
| V1 | Medium | CSP still allows `'unsafe-inline'` scripts (enforced on production) | Nonce policy built, report-only, off by default; enforcing needs the owner |
| V2 | Medium | Admin sign-in page reachable from an arbitrary address on production (`ADMIN_ALLOWED_IPS` empty or includes the tester) | Owner item 13; start-up warning added |
| V3 | Medium | Database account probably has structure rights | SQL and rollback prepared (owner item 16) |
| V4 | Medium | App-to-web session bridge minted 30-day sessions that sign-out could not end; no limiter | Fixed (24 hours, limiter, redirect helper) |
| V5 | Medium | API inventory was 28 lines for 138 routes; no test checked route protection | Inventory regenerated; route tests added |
| V6 | Medium | Public repository exposes the owner's email address and hosting identifiers (database and user names, build ids, an owner PC address) | Owner decision, item 17 (not changed) |
| V7 | Low | Wildcard CORS and missing origin check on the guest-comment API | Fixed |
| V8 | Low | Public readiness endpoint listed dependency status | Fixed (operator secret for details) |
| V9 | Low | Comment route opened a Redis connection per request | Fixed (shared client, fails closed) |
| V10 | Low | Anonymous deal view counter had no per-address limit | Fixed (120 per minute) |
| V11 | Low | Environment was checked only on first use; a malformed URL hid the variable name | Fixed (start-up check, schema) |
| V12 | Low | `.env.example` missed 38 variables | Fixed |
| V13 | Low | CI runs no tests and no build, so no security test gates a merge | Owner item 19 (snippet ready) |
| V14 | Low | Hard-coded owner email in `BOOTSTRAP_EMAIL_APPROVED` (first super administrator) | Owner decision, item 17; the bootstrap flow was not changed |
| V15 | Low | `nodemailer` 7.0.13 advisories (SMTP command injection via `envelope.size` and the transport name) | Not reachable: only a fixed transport with `to`, `subject`, `text` is used (`src/server/customer/email.ts`). A fix needs a major upgrade that `next-auth` 4 does not accept; wait for a 7.x patch |
| V16 | Low | `effect` and `@prisma/config` ReDoS advisory (build tooling); `npm audit` suggests a Prisma downgrade | Not applied; build-time only |
| V17 | Info | `/api/health` is public (status ok only) | Accepted |

Dependency audit (production dependencies): 6 high, 0 critical, 0 moderate, 0 low: `nodemailer`, `next-auth` and `@next-auth/prisma-adapter` (through nodemailer), `effect`, `@prisma/config` and `prisma` (through effect). CI fails only on critical.
