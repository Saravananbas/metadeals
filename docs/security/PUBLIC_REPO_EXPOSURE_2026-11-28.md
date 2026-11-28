# Public repository exposure assessment, 28 Nov 2026

The repository `Saravananbas/metadeals` is **public**. Everything below is readable by anyone, including every commit. Nothing was changed.

| # | Item | Where | Risk |
|---|---|---|---|
| 1 | Owner's personal email address | `.env.example`, `src/server/auth/service.ts` (first super administrator approval), `scripts/auth-integration-test.ts`, `tests/auth.test.ts`, `tests/env.test.ts`, `reports/SECURITY-DECISIONS.md` | **Medium**: spam and phishing target; it also names who becomes the first super administrator if bootstrap were ever enabled (`AUTH_BOOTSTRAP_ENABLED`, must stay off) |
| 2 | The same address as **commit author** in 117 of 123 commits | Git history | Medium, permanent unless history is rewritten |
| 3 | GitHub username | everywhere | Low (public by nature) |
| 4 | Hosting account and database identifiers (`u113628361_*` database and user names, server host `srv1873.hstgr.io`) | `docs/ai-deal-intelligence/architecture-audit.md`, `docs/security/PRODUCTION_LAUNCH_TRACKER.md`, `STAGING_CREDENTIAL_ROTATION_STEPS.md`, `STAGING_DEPLOYMENT_CHECKLIST.md` | Medium: tells an attacker the exact database and user names to target; useless without the password, but removes guesswork. Remote MySQL rules limit who can connect |
| 5 | A hosting server IP (`193.203.184.227`) | `PRODUCTION_LAUNCH_TRACKER.md` | Low |
| 6 | The owner's home internet address (`124.123.129.131`) | `HOSTINGER_PROXY_VALIDATION.md`, `INFRASTRUCTURE_RUNBOOKS.md`, `tests/admin-ip-proxy.test.ts` | Low-medium: reveals the owner's location region and ISP; the address has since changed |
| 7 | Google Tag Manager id `GTM-NM5TR8GZ` | `GoogleTagManager.tsx` | None (public in every page) |
| 8 | Security documentation (architecture, route inventory, open holds, test accounts' existence) | `docs/security/` | Medium: a map of what is and is not protected, including "admin login open to all addresses" |

**Not found:** passwords, private keys, API keys, tokens, connection strings with passwords, `.env` files, backups or dumps (Gitleaks, Trivy and a pattern search over all history).

## Recommendation
1. **Make the repository private** (GitHub: Settings > General > Danger Zone > Change visibility). It removes items 1 to 6 and 8 from public view at once and costs nothing. Check first that Hostinger deploys use a connection that works for private repositories (an access token or deploy key; the deploy link may need reconnecting) and that CI minutes are sufficient. Do it on staging first if possible.
2. Remove the email from source (`BOOTSTRAP_EMAIL_APPROVED` from an environment setting instead of code; tests use `@example.test`). This only helps going forward.
3. Anything already published may have been copied or cached: making the repo private does not undo that. Treat the email as public. Rewriting history (to change the commit author or remove files) is destructive for every clone and open branch; **not recommended** unless you need it, and not done.
4. For future commits, use GitHub's no-reply email address as the Git author (Settings > Emails > "Keep my email addresses private").
5. Move hosting identifiers out of the docs (replace with placeholders) if the repo stays public.

Decision needed from the owner: visibility change. Nothing was done.
