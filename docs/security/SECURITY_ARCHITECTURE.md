# Security architecture

## Layers
1. **Edge / hosting** (Hostinger): TLS and the reverse proxy. Facts about header handling are UNVERIFIED (see `NEEDS-VALIDATION.md`).
2. **`src/proxy.ts`**: optional IP allow-list for the admin portal; answers "Page is not available" (404) to others. Uses `src/server/client-ip.ts`.
3. **Response headers** (`next.config.ts`): nosniff, frame denial (X-Frame-Options and CSP `frame-ancestors`), referrer policy, permissions policy, HSTS in production, and a **Report-Only** full CSP.
4. **Route guards**: staff session + permission per branch; customer session derived server-side; origin check on state-changing requests; strict zod schemas on writes; body size caps.
5. **Data access**: Prisma with ownership in every `where`; parameterised raw SQL only; MariaDB (no RLS).
6. **Outbound requests**: product fetching only to allowlisted retailers over https, resolved address pinned, private ranges blocked, redirect hops re-checked, size and idle timeouts. Fixed hosts for Cuelinks, YouTube, Telegram, WhatsApp, Resend.
7. **Media**: every upload is re-encoded to WebP by sharp with pixel and size caps; keys are server-generated UUIDs; reads validate the key pattern.
8. **Logging**: pino with redaction of secrets and nested fields; errors returned to clients are generic.

## Trust boundaries
Anonymous to public routes; customer to own records; staff by role; machines by shared secrets. The only cross-principal data (public forum content) goes through allow-list serializers that never include email or customer id.

## CSP rollout plan
The Report-Only policy allows self, inline scripts (needed by Next today), YouTube frames, https images. Steps: deploy to staging; browse every page (home, deal, forum, sign-in with Google/Apple, post-deal) with the browser console open; fix violations; switch the header to enforcing. A nonce-based policy (dropping `'unsafe-inline'`) needs every page to be dynamic and is NEEDS_VALIDATION for Next 16.

## Single points of trust
`AUTH_SESSION_SECRET`, `AUTH_TOTP_ENCRYPTION_KEY`, `NEXTAUTH_SECRET` (distinct, enforced in `src/config/env.ts`), the database user, the Hostinger account.

## Update 27 Nov 2026
- **Production now enforces the CSP** (observed on `metadeals4u.in`: `Content-Security-Policy` with `script-src 'self' 'unsafe-inline' ...`, HSTS, `X-Frame-Options: DENY`, nosniff, referrer and permissions policies; the host adds `upgrade-insecure-requests`). Staging sends the same.
- **Nonce policy prepared, off by default.** `src/server/security/csp.ts` builds a policy with a per-request nonce and `'strict-dynamic'` (no `'unsafe-inline'` scripts). With `CSP_NONCE_MODE=report-only`, `src/proxy.ts` adds it as a **report-only** header to page requests and passes the nonce to Next.js; `GoogleTagManager.tsx` stamps its inline loader with it. Violations are posted to `POST /api/v1/csp-report` (8 KB cap, throttled, logs `csp_violation` with the directive, the blocked host and the page path only). Pages must render per request to carry a nonce, so turning it on removes cached HTML; judge the speed cost on staging before any enforcement. Nothing enforces it.
- `src/proxy.ts` now has two jobs: the admin address rule (unchanged, still decided first for `/admin`, the admin APIs and the staff sign-in paths) and the optional nonce header for pages.
- Route protection is now checked by `tests/route-security.test.ts` and `tests/route-anonymous-access.test.ts` against `docs/security/API_SECURITY_INVENTORY.md`.
- Roles are unchanged: `SUPER_ADMIN`, `ADMIN`, `EDITOR`, `COMMUNITY_MODERATOR` (staff) and customers; the brief's `DEAL_MANAGER`, `MODERATOR` and `USER` names were not introduced.
- Sessions: staff sessions are database rows with a one-hour inactivity and twelve-hour absolute limit, a new session on every sign-in (the old one is revoked), and all of a person's sessions are deleted on a role change, suspension, disable, password change and moderator revocation (`src/server/auth/service.ts`, `account-state.ts`, `community/moderators.ts`; covered by the account, lockout and moderator tests). Customer sessions are signed cookies: 24 hours, or 30 days with "remember me" for password sign-ins; the session is re-checked against the customer record on every read, so a disabled account is refused at once.

## CSP status (13 Nov 2026)
- **Staging: enforcing.** The policy in `next.config.ts` is sent as `Content-Security-Policy` (checked on `staging.metadeals4u.in`). It lists only `self`, `www.youtube.com`, `s.ytimg.com`, `www.youtube-nocookie.com` and `https:` for images, with no wildcard script source.
- **Inline scripts are still allowed** (`script-src ... 'unsafe-inline'`) because Next.js needs them for page start-up. The policy therefore limits where resources load from; it does **not** stop an injected inline script. `unsafe-eval` is not allowed.
- **Production: not enforcing yet** (default is report-only until `CSP_MODE=enforce` or the staging package file is used). Not verified on staging: completed Google/Apple sign-in, YouTube embeds, signed-in screens.
- **Nonce-based CSP: deferred, a future improvement, not a completed control.** It needs every page rendered dynamically per request (a forced migration) and a full re-test; it would remove `'unsafe-inline'`.
- The host adds its own `Content-Security-Policy: upgrade-insecure-requests` header on staging; both headers apply.
