# Admin sign-in restriction: investigation and plan (28 Nov 2026)

Status: **investigation only. Nothing on production or staging was changed.**

## Why the admin login is reachable from any address
`ADMIN_ALLOWED_IPS` is **not set** in the production settings file (`hbuilds/config/.env`). Read-only check on 28 Nov 2026: the file was read over SSH, only the *names* of six non-secret settings were looked up and only "set / not set, length" printed; no value was shown or copied. Result:

| Setting | Production |
|---|---|
| `ADMIN_ALLOWED_IPS` | **not set** (so `src/server/ip-allow.ts` returns `no-list` and `src/proxy.ts` lets everyone through, by design) |
| `TRUSTED_PROXY_HOPS` | not set (default 1, which is correct) |
| `CSP_MODE` | set |
| `CSP_NONCE_MODE` | not set (nonce policy off) |
| `REDIS_URL` | **not set** (rate limits fall back to per-process memory; see risks) |

It is a missing setting, not a code defect. The code rule itself is tested (`tests/admin-ip-proxy.test.ts`).

## Forwarded-address handling on production (verified)
The secret-guarded probe `/api/health/network` was called on `metadeals4u.in` with and without a forged `X-Forwarded-For: 1.2.3.4` (secret read from the local ignored file, never printed):
- The proxy adds the real visitor address at the **end** of `x-forwarded-for` (repeated by proxy layers) and **overwrites** `x-real-ip`.
- The forged entry appears only at the start of the list. `clientIpUsed` stayed the real address in both calls, `trustedProxyHops` = 1, `adminRuleForThisClient` = `no-list`.
- Same behaviour as staging (`HOSTINGER_PROXY_VALIDATION.md`). A visitor cannot choose their own address, so an allow-list would be effective.
- The visitor address seen on 13 Nov and on 28 Nov differs: **the owner's home address changes** (dynamic ISP address). A single fixed address would lock the owner out.

## Options (owner decision)
| Option | Effect | Risk |
|---|---|---|
| A. Set `ADMIN_ALLOWED_IPS` to the ISP's range (CIDR, e.g. a /24) plus any office or VPN address | Admin pages, admin APIs and staff sign-in return "Page is not available" elsewhere | Dynamic address or mobile data = locked out until the setting is changed in the hosting file |
| B. Leave open, rely on existing controls | Argon2id, mandatory TOTP, lockout, rate limits, `__Host-` cookies already apply | Login page and brute-force surface stay public; with no Redis the rate limiter is per process |
| C. Put a fixed-address VPN or a tunnel in front (best long term) | Allow-list holds one stable address | Needs setup and a monthly cost |

Recommendation: **C if affordable, otherwise A with a /24 or /20 of the ISP plus a VPN address, and a tested recovery path**. Do not choose a single /32.

## Safe configuration (when approved)
1. Staging first: add `ADMIN_ALLOWED_IPS='<range>,<range>'` to the staging settings, rebuild, confirm sign-in from the allowed network and the 404 from mobile data. Do not touch production until that passes.
2. Production: edit the file `~/domains/metadeals4u.in/hbuilds/config/.env` (one line, final newline required, see the notes in memory), then redeploy. Do this only in a requested promotion step.
3. Keep `TRUSTED_PROXY_HOPS` unset (1).
4. Add a Redis server before relying on throttling (REDIS_URL unset today).

## Rollback
Remove the `ADMIN_ALLOWED_IPS` line (or set it empty) in the same file and redeploy: the rule returns to `no-list`. Recovery does not depend on the website, only on hosting file access (SSH key or hPanel), which is outside the allow-list. Confirm that access works from a second network before applying.

## Code change made
None needed for the rule. The start-up check (`src/config/startup-check.ts`) already logs a warning when the list is empty in production.
