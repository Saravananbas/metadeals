# Secret management

Variable names only; never values.

## Where secrets live
- **Production/staging:** Hostinger hPanel, Environment variables. Next.js bakes some values at build, so redeploy after changes.
- **Local:** `.env` (ignored). **Downloads from hosting:** `staging/` (ignored). **Backups** of the working folder contain these files: keep private.
- **Never** in Git: `.gitignore` covers `.env`, `.env.*` (except `.env.example`), `staging/`, `.local/`, key files. `tests/security-regression.test.ts` fails if a secret-like file is tracked or key material appears in a tracked file.

## Inventory (server only)
`DATABASE_URL`, `REDIS_URL`, `NEXTAUTH_SECRET`, `AUTH_SESSION_SECRET`, `AUTH_TOTP_ENCRYPTION_KEY`, `GOOGLE_CLIENT_SECRET`, `APPLE_CLIENT_SECRET`, `RESEND_API_KEY`, `SMTP_PASSWORD`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET`, `ANALYTICS_CRON_SECRET`, `CUELINKS_API_KEY`, `AMAZON_PAAPI_*`, `FLIPKART_AFFILIATE_*`, `WHATSAPP_API_TOKEN`, `YOUTUBE_DATA_API_KEY`, `S3_*` keys.
Public (`NEXT_PUBLIC_`): `APP_URL`, `APP_ENV` only. **Never put a secret in a `NEXT_PUBLIC_` variable.**
Configuration flags (not secret): `ADMIN_ALLOWED_IPS`, `TRUSTED_PROXY_HOPS`, `COMMUNITY_ENABLED`, `MESSAGES_ENABLED`, `COMMUNITY_*`, `CUELINKS_REDIRECT_MODE`.

## Rules
1. Auth secrets must be distinct and strong; production start-up refuses weak or shared ones (`src/config/env.ts`).
2. `AUTH_DISABLED_DEV` and `AUTH_BOOTSTRAP_ENABLED` must never be set in production.
3. Do not log secrets; logging redaction covers common names including nested fields. Keep logs private.
4. Rotate on suspicion of exposure. Held rotations are listed in `HOLD_FOR_OWNER_APPROVAL.md`.
5. Start-up validation covers database, Redis, storage and auth secrets only; third-party keys and webhook/cron secrets are not validated at boot (the cron and webhook routes fail closed when theirs is missing).
6. **Added 27 Nov 2026:** when the server starts in production, `src/instrumentation.ts` runs `checkStartupEnvironment` (`src/config/startup-check.ts`). It logs `startup_environment_error` lines (invalid database or auth settings, a placeholder such as `REPLACE_...` left in a secret, a secret-like `NEXT_PUBLIC_` name, `NEXTAUTH_URL` not https, `AUTH_DISABLED_DEV` set) and `startup_environment_warning` lines (admin address list empty, CSP not enforcing, cron secret short, Redis missing, odd proxy hop count). Names only, never values. The server keeps running either way. A malformed URL is now reported by variable name instead of a bare TypeError.
7. `NEXT_PUBLIC_` variables today (all non-secret): `APP_URL`, `APP_ENV`, `GTM_ID`, `PLAY_STORE_URL`, `APP_STORE_URL`, `SOCIAL_LINKS`. `.env.example` documents every variable the code reads (extra ones are commented out on purpose).

## Scanning
Tracked files and 36 commits were scanned (key patterns, secret-like file names, connection strings with passwords): nothing real found. CI does not yet run a secret scanner; `tests/security-regression.test.ts` is the in-repo check.

27 Nov 2026 re-scan of all 101 commits with a pattern search (private keys, `AKIA`, `sk_live_`, `ghp_`, `AIza`, and `NAME=value` for password, secret, token and key names): every hit is a placeholder (`REPLACE_...`, `xxxxx`, `your_...`) in `.env.example` or documentation, or a test constant on a disposable database. Only `.env.example` is a tracked env file; no `.map`, `.pem` or key files are tracked. **Limits:** this is a pattern search, not Gitleaks (not installed; installation needs the owner's approval), and the production bundle was not scanned for secrets because the isolated build was checked for success only (see `SECURITY_REMEDIATION_LOG.md`). **The repository is public** (see `HOLD_FOR_OWNER_APPROVAL.md` item 17): the owner's email address and hosting identifiers are visible in it; no password or key was found.
