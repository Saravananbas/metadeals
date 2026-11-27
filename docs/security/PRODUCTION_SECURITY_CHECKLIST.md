# Production security checklist

Tick only what has been verified. "Verified" means tested or observed, not assumed.

## Done in code (this branch, not yet deployed)
- [x] Script injection in deal structured data closed (unit test)
- [x] Generic API errors (unit test)
- [x] One trusted client-address rule everywhere (unit tests)
- [x] Admin permission gaps closed (source checks + review)
- [x] Upload size must be declared
- [x] Suspended members cannot change identity
- [x] Secret scan test in the test suite
- [x] Report-Only CSP

## Before going live (owner / staging)
- [ ] Deploy this branch to staging
- [ ] From a phone on mobile data: `/admin/login` shows "Page is not available"; from your network it loads
- [ ] `ADMIN_ALLOWED_IPS` set in production; `TRUSTED_PROXY_HOPS=1` confirmed correct
- [ ] Sign in as an EDITOR on staging: merchant directory edit, category delete, scraper scan, Cuelinks stats all return 403
- [ ] Sign in as an ADMIN: the same actions work
- [ ] Two customer accounts on a disposable database: A cannot open B's submission, profile edit or message thread
- [ ] Avatar and submission image upload works on staging (the 411 rule depends on Hostinger sending the length)
- [ ] CSP Report-Only: browse every page with the console open, fix violations, then enforce (hold item 1)
- [ ] Runtime database user without DDL rights (hold item 2)
- [ ] Remote MySQL rules removed (hold item 3)
- [ ] Staging database password changed; cron secret replaced if desired (hold items 4, 5)
- [ ] Daily backup restored into a scratch database once, date recorded
- [ ] `AUTH_DISABLED_DEV` and `AUTH_BOOTSTRAP_ENABLED` absent in production
- [ ] HTTPS only; HSTS present in the production response
- [ ] `ANALYTICS_CRON_SECRET` set and the cron job shows `{"ok":true…}`
- [ ] GitHub: branch protection, secret scanning and push protection enabled in repository settings; CI runs `npm test` security file
- [ ] Legal review of Privacy, Terms, Cookie and Disclaimer pages
- [ ] Decide held items 6 to 11 and 15

## Added 27 Nov 2026 (branch `security/hardening-2026-11`)
- [ ] Merge the branch to staging by pull request; run `npm run security:inventory` and confirm `docs/security/API_SECURITY_INVENTORY.md` has no diff
- [ ] Production environment: `NEXTAUTH_URL` is https, `ANALYTICS_CRON_SECRET` is 24+ characters, `MESSAGES_ENABLED` as intended; after a restart the server log has no `startup_environment_error` line (warnings name each protection that is off)
- [ ] `/api/health/ready` from outside answers only `{"status":"ready"}`; with the `x-cron-secret` header it shows the database and Redis checks
- [ ] App sign-in on a phone: the forum, Post a Deal and profile tabs open signed in; after 24 hours they ask to sign in again through the app
- [ ] Guest-comment API: from another site's page the request is refused (no `Access-Control-Allow-Origin` header)
- [ ] Optional: `CSP_NONCE_MODE=report-only` on staging, then read `csp_violation` log lines (held item 18)
- [ ] CI step (held item 19). Add after the dependency audit step, then confirm it passes on staging before relying on it:

```yaml
      - name: Security regression tests (no database)
        run: |
          npm run test:security
          npm run test:routes
```

## Known unverified areas
Hostinger header behaviour, database grants, backup restore, frontend bundle built by Hostinger, Python extractor (not deployed), scraper workers.
