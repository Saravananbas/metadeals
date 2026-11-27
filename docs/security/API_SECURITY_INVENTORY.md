# API security inventory

Generated from the source by `node scripts/security/route-inventory.mjs` (do not edit by hand). 139 route files, 194 method handlers.
`npm test` runs `tests/route-security.test.ts`, which fails when a route is added without being classified, a write has no origin check, or an anonymous call to a protected route does not answer 401/403.

## How to read it
- **Access** is what the code does for that method: Staff = staff session via `adminApi`/`authorize` (the handler then checks the role or permission; `Permissions seen` lists the permission names in the file). Member = `customerApi`/`communityWrite` (cookie session with same-origin check on writes, or an app Bearer token, which ignores cookies). Public = no sign-in.
- **Origin check** = a write (POST/PUT/PATCH/DELETE) refuses a request whose Origin is not this site. Bearer-token and operator-secret calls cannot be forged by a browser, so they carry no origin check by design.
- **Rate limit** = the route or a helper it calls limits requests (a per-address or per-account counter). Login, password and lockout limits live in the services (`src/server/auth`, `src/server/customer/service.ts`).

## Summary
Access: Staff session (role/permission checked in the handler) 49; Public 36; Operator secret header 3; Provider signature 1; Public, member optional 9; Signed-in member (cookie or app token) 87; Public, member optional 7; Community moderator 2.
Writes without an origin check: POST /api/auth/[...nextauth]; POST /api/v1/community/posts/[ref]/view; POST /api/v1/csp-report; POST /api/v1/deals/[slug]/share; POST /api/v1/deals/[slug]/view; POST /api/v1/mobile/auth/[provider]; POST /api/v1/mobile/auth/login.

| Method | Route | Access | Origin check (writes) | Rate limit | Permissions seen | Source |
|---|---|---|---|---|---|---|
| GET | `/api/admin/accounts/[id]/access` | Staff session (role/permission checked in the handler) | n/a | no | account:role:update | `src/app/api/admin/accounts/[id]/access/route.ts` |
| PUT | `/api/admin/accounts/[id]/access` | Staff session (role/permission checked in the handler) | checked | no | account:role:update | `src/app/api/admin/accounts/[id]/access/route.ts` |
| PATCH | `/api/admin/accounts/[id]` | Staff session (role/permission checked in the handler) | checked | no | account:read | `src/app/api/admin/accounts/[id]/route.ts` |
| POST | `/api/admin/accounts/[id]/state` | Staff session (role/permission checked in the handler) | checked | no | account:read | `src/app/api/admin/accounts/[id]/state/route.ts` |
| GET | `/api/admin/accounts` | Staff session (role/permission checked in the handler) | n/a | no | account:read, account:create:super-admin, account:create:admin, account:create:editor | `src/app/api/admin/accounts/route.ts` |
| POST | `/api/admin/accounts` | Staff session (role/permission checked in the handler) | checked | no | account:read, account:create:super-admin, account:create:admin, account:create:editor | `src/app/api/admin/accounts/route.ts` |
| GET | `/api/admin/audit` | Staff session (role/permission checked in the handler) | n/a | no | audit:read | `src/app/api/admin/audit/route.ts` |
| GET | `/api/admin/network-check` | Staff session (role/permission checked in the handler) | n/a | no | - | `src/app/api/admin/network-check/route.ts` |
| GET | `/api/auth/[...nextauth]` | Public | n/a | no | - | `src/app/api/auth/[...nextauth]/route.ts` |
| POST | `/api/auth/[...nextauth]` | Public | MISSING | no | - | `src/app/api/auth/[...nextauth]/route.ts` |
| POST | `/api/auth/login` | Public | checked | no | - | `src/app/api/auth/login/route.ts` |
| POST | `/api/auth/logout` | Public | checked | no | - | `src/app/api/auth/logout/route.ts` |
| POST | `/api/auth/password-reset/confirm` | Public | checked | no | - | `src/app/api/auth/password-reset/confirm/route.ts` |
| POST | `/api/auth/password-reset/request` | Public | checked | no | - | `src/app/api/auth/password-reset/request/route.ts` |
| POST | `/api/auth/password-reset/temp-change` | Public | checked | no | - | `src/app/api/auth/password-reset/temp-change/route.ts` |
| GET | `/api/auth/session` | Public | n/a | no | - | `src/app/api/auth/session/route.ts` |
| POST | `/api/auth/setup/complete` | Public | checked | no | - | `src/app/api/auth/setup/complete/route.ts` |
| POST | `/api/auth/setup/start` | Public | checked | no | - | `src/app/api/auth/setup/start/route.ts` |
| POST | `/api/cron/analytics-rollup` | Operator secret header | n/a (secret) | no | - | `src/app/api/cron/analytics-rollup/route.ts` |
| GET | `/api/health/network` | Operator secret header | n/a | no | - | `src/app/api/health/network/route.ts` |
| GET | `/api/health/ready` | Operator secret header | n/a | no | - | `src/app/api/health/ready/route.ts` |
| GET | `/api/health` | Public | n/a | no | - | `src/app/api/health/route.ts` |
| POST | `/api/telegram/webhook` | Provider signature | n/a (secret) | no | - | `src/app/api/telegram/webhook/route.ts` |
| GET | `/api/v1/admin/[...path]` | Staff session (role/permission checked in the handler) | n/a | no | analytics:view, affiliate:view, affiliate:manage, scraper:use, deal:edit, deal:publish | `src/app/api/v1/admin/[...path]/route.ts` |
| POST | `/api/v1/admin/[...path]` | Staff session (role/permission checked in the handler) | checked | no | analytics:view, affiliate:view, affiliate:manage, scraper:use, deal:edit, deal:publish | `src/app/api/v1/admin/[...path]/route.ts` |
| PUT | `/api/v1/admin/[...path]` | Staff session (role/permission checked in the handler) | checked | no | analytics:view, affiliate:view, affiliate:manage, scraper:use, deal:edit, deal:publish | `src/app/api/v1/admin/[...path]/route.ts` |
| PATCH | `/api/v1/admin/[...path]` | Staff session (role/permission checked in the handler) | checked | no | analytics:view, affiliate:view, affiliate:manage, scraper:use, deal:edit, deal:publish | `src/app/api/v1/admin/[...path]/route.ts` |
| DELETE | `/api/v1/admin/[...path]` | Staff session (role/permission checked in the handler) | checked | no | analytics:view, affiliate:view, affiliate:manage, scraper:use, deal:edit, deal:publish | `src/app/api/v1/admin/[...path]/route.ts` |
| PUT | `/api/v1/admin/affiliate/retailers/[id]` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/affiliate/retailers/[id]/route.ts` |
| POST | `/api/v1/admin/affiliate/retailers/[id]/test` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/affiliate/retailers/[id]/test/route.ts` |
| GET | `/api/v1/admin/affiliate/retailers` | Staff session (role/permission checked in the handler) | n/a | no | - | `src/app/api/v1/admin/affiliate/retailers/route.ts` |
| POST | `/api/v1/admin/affiliate/retailers` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/affiliate/retailers/route.ts` |
| POST | `/api/v1/admin/announcements/[id]/publish` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/announcements/[id]/publish/route.ts` |
| PATCH | `/api/v1/admin/announcements/[id]` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/announcements/[id]/route.ts` |
| DELETE | `/api/v1/admin/announcements/[id]` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/announcements/[id]/route.ts` |
| GET | `/api/v1/admin/announcements/publishers` | Staff session (role/permission checked in the handler) | n/a | no | - | `src/app/api/v1/admin/announcements/publishers/route.ts` |
| PUT | `/api/v1/admin/announcements/publishers` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/announcements/publishers/route.ts` |
| GET | `/api/v1/admin/announcements` | Staff session (role/permission checked in the handler) | n/a | no | - | `src/app/api/v1/admin/announcements/route.ts` |
| POST | `/api/v1/admin/announcements` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/announcements/route.ts` |
| PUT | `/api/v1/admin/bank-rules/[id]` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/bank-rules/[id]/route.ts` |
| DELETE | `/api/v1/admin/bank-rules/[id]` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/bank-rules/[id]/route.ts` |
| GET | `/api/v1/admin/bank-rules` | Staff session (role/permission checked in the handler) | n/a | no | - | `src/app/api/v1/admin/bank-rules/route.ts` |
| POST | `/api/v1/admin/bank-rules` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/bank-rules/route.ts` |
| PATCH | `/api/v1/admin/banks/[id]` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/banks/[id]/route.ts` |
| DELETE | `/api/v1/admin/banks/[id]` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/banks/[id]/route.ts` |
| GET | `/api/v1/admin/banks` | Staff session (role/permission checked in the handler) | n/a | no | - | `src/app/api/v1/admin/banks/route.ts` |
| POST | `/api/v1/admin/banks` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/banks/route.ts` |
| POST | `/api/v1/admin/community/comments/[id]/[action]` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/community/comments/[id]/[action]/route.ts` |
| PATCH | `/api/v1/admin/community/communities/[id]` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/community/communities/[id]/route.ts` |
| GET | `/api/v1/admin/community/communities` | Staff session (role/permission checked in the handler) | n/a | no | - | `src/app/api/v1/admin/community/communities/route.ts` |
| POST | `/api/v1/admin/community/communities` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/community/communities/route.ts` |
| POST | `/api/v1/admin/community/dm-reports/[id]/resolve` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/community/dm-reports/[id]/resolve/route.ts` |
| GET | `/api/v1/admin/community/dm-reports` | Staff session (role/permission checked in the handler) | n/a | no | - | `src/app/api/v1/admin/community/dm-reports/route.ts` |
| POST | `/api/v1/admin/community/members/[id]/[action]` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/community/members/[id]/[action]/route.ts` |
| POST | `/api/v1/admin/community/posts/[id]/[action]` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/community/posts/[id]/[action]/route.ts` |
| GET | `/api/v1/admin/community/queue` | Staff session (role/permission checked in the handler) | n/a | no | - | `src/app/api/v1/admin/community/queue/route.ts` |
| POST | `/api/v1/admin/community/reports/[id]/resolve` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/community/reports/[id]/resolve/route.ts` |
| GET | `/api/v1/admin/community/reports` | Staff session (role/permission checked in the handler) | n/a | no | - | `src/app/api/v1/admin/community/reports/route.ts` |
| GET | `/api/v1/admin/intelligence-controls` | Staff session (role/permission checked in the handler) | n/a | no | deal:publish | `src/app/api/v1/admin/intelligence-controls/route.ts` |
| POST | `/api/v1/admin/intelligence-controls` | Staff session (role/permission checked in the handler) | checked | no | deal:publish | `src/app/api/v1/admin/intelligence-controls/route.ts` |
| GET | `/api/v1/admin/moderation/[...path]` | Staff session (role/permission checked in the handler) | n/a | no | - | `src/app/api/v1/admin/moderation/[...path]/route.ts` |
| POST | `/api/v1/admin/moderation/[...path]` | Staff session (role/permission checked in the handler) | checked | no | - | `src/app/api/v1/admin/moderation/[...path]/route.ts` |
| GET | `/api/v1/admin/users/members` | Staff session (role/permission checked in the handler) | n/a | no | - | `src/app/api/v1/admin/users/members/route.ts` |
| GET | `/api/v1/admin/users/visitors` | Staff session (role/permission checked in the handler) | n/a | no | - | `src/app/api/v1/admin/users/visitors/route.ts` |
| POST | `/api/v1/analytics/collect` | Public | checked | no | - | `src/app/api/v1/analytics/collect/route.ts` |
| GET | `/api/v1/avatars/[handle]` | Public | n/a | no | - | `src/app/api/v1/avatars/[handle]/route.ts` |
| GET | `/api/v1/catalog` | Public | n/a | no | - | `src/app/api/v1/catalog/route.ts` |
| GET | `/api/v1/community/announcements` | Public, member optional | n/a | yes | - | `src/app/api/v1/community/announcements/route.ts` |
| PUT | `/api/v1/community/comments/[id]/like` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/comments/[id]/like/route.ts` |
| DELETE | `/api/v1/community/comments/[id]/like` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/comments/[id]/like/route.ts` |
| PATCH | `/api/v1/community/comments/[id]` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/comments/[id]/route.ts` |
| DELETE | `/api/v1/community/comments/[id]` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/comments/[id]/route.ts` |
| PUT | `/api/v1/community/comments/[id]/vote` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/comments/[id]/vote/route.ts` |
| DELETE | `/api/v1/community/comments/[id]/vote` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/comments/[id]/vote/route.ts` |
| PUT | `/api/v1/community/communities/[slug]/follow` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/communities/[slug]/follow/route.ts` |
| DELETE | `/api/v1/community/communities/[slug]/follow` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/communities/[slug]/follow/route.ts` |
| GET | `/api/v1/community/communities/[slug]` | Public, member optional | n/a | yes | - | `src/app/api/v1/community/communities/[slug]/route.ts` |
| GET | `/api/v1/community/communities` | Public, member optional | n/a | yes | - | `src/app/api/v1/community/communities/route.ts` |
| GET | `/api/v1/community/discussions` | Public, member optional | n/a | yes | - | `src/app/api/v1/community/discussions/route.ts` |
| GET | `/api/v1/community/draft` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/community/draft/route.ts` |
| PUT | `/api/v1/community/draft` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/draft/route.ts` |
| DELETE | `/api/v1/community/draft` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/draft/route.ts` |
| GET | `/api/v1/community/feed` | Public, member optional | n/a | yes | - | `src/app/api/v1/community/feed/route.ts` |
| DELETE | `/api/v1/community/images/[id]` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/images/[id]/route.ts` |
| GET | `/api/v1/community/images/[id]` | Public, member optional | n/a | no | - | `src/app/api/v1/community/images/[id]/route.ts` |
| POST | `/api/v1/community/images` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/images/route.ts` |
| GET | `/api/v1/community/mentions` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/community/mentions/route.ts` |
| POST | `/api/v1/community/notifications/read` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/notifications/read/route.ts` |
| GET | `/api/v1/community/notifications` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/community/notifications/route.ts` |
| GET | `/api/v1/community/overview` | Public, member optional | n/a | yes | - | `src/app/api/v1/community/overview/route.ts` |
| GET | `/api/v1/community/posts/[ref]/comments` | Public, member optional | n/a | yes | - | `src/app/api/v1/community/posts/[ref]/comments/route.ts` |
| POST | `/api/v1/community/posts/[ref]/comments` | Signed-in member (cookie or app token) | checked | yes | - | `src/app/api/v1/community/posts/[ref]/comments/route.ts` |
| PUT | `/api/v1/community/posts/[ref]/like` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/posts/[ref]/like/route.ts` |
| DELETE | `/api/v1/community/posts/[ref]/like` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/posts/[ref]/like/route.ts` |
| GET | `/api/v1/community/posts/[ref]` | Signed-in member (cookie or app token) | n/a | yes | - | `src/app/api/v1/community/posts/[ref]/route.ts` |
| PATCH | `/api/v1/community/posts/[ref]` | Signed-in member (cookie or app token) | checked | yes | - | `src/app/api/v1/community/posts/[ref]/route.ts` |
| DELETE | `/api/v1/community/posts/[ref]` | Signed-in member (cookie or app token) | checked | yes | - | `src/app/api/v1/community/posts/[ref]/route.ts` |
| PUT | `/api/v1/community/posts/[ref]/save` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/posts/[ref]/save/route.ts` |
| DELETE | `/api/v1/community/posts/[ref]/save` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/posts/[ref]/save/route.ts` |
| POST | `/api/v1/community/posts/[ref]/view` | Public, member optional | MISSING | yes | - | `src/app/api/v1/community/posts/[ref]/view/route.ts` |
| PUT | `/api/v1/community/posts/[ref]/vote` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/posts/[ref]/vote/route.ts` |
| DELETE | `/api/v1/community/posts/[ref]/vote` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/posts/[ref]/vote/route.ts` |
| POST | `/api/v1/community/posts` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/posts/route.ts` |
| GET | `/api/v1/community/profiles/[handle]` | Public, member optional | n/a | yes | - | `src/app/api/v1/community/profiles/[handle]/route.ts` |
| POST | `/api/v1/community/reports` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/community/reports/route.ts` |
| POST | `/api/v1/csp-report` | Public | MISSING | yes | - | `src/app/api/v1/csp-report/route.ts` |
| POST | `/api/v1/customer/[action]` | Public | checked | yes | - | `src/app/api/v1/customer/[action]/route.ts` |
| GET | `/api/v1/customer/auth-options` | Public | n/a | no | - | `src/app/api/v1/customer/auth-options/route.ts` |
| GET | `/api/v1/customer/badges` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/customer/badges/route.ts` |
| GET | `/api/v1/customer/community/activity` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/customer/community/activity/route.ts` |
| PUT | `/api/v1/customer/community/follows/[handle]` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/community/follows/[handle]/route.ts` |
| DELETE | `/api/v1/customer/community/follows/[handle]` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/community/follows/[handle]/route.ts` |
| GET | `/api/v1/customer/community/moderation` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/customer/community/moderation/route.ts` |
| POST | `/api/v1/customer/community/moderation` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/community/moderation/route.ts` |
| GET | `/api/v1/customer/community/profile` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/customer/community/profile/route.ts` |
| PATCH | `/api/v1/customer/community/profile` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/community/profile/route.ts` |
| PUT | `/api/v1/customer/community/stars/[handle]` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/community/stars/[handle]/route.ts` |
| DELETE | `/api/v1/customer/community/stars/[handle]` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/community/stars/[handle]/route.ts` |
| GET | `/api/v1/customer/dashboard` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/customer/dashboard/route.ts` |
| GET | `/api/v1/customer/deal-check` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/customer/deal-check/route.ts` |
| GET | `/api/v1/customer/identity/available` | Signed-in member (cookie or app token) | n/a | yes | - | `src/app/api/v1/customer/identity/available/route.ts` |
| POST | `/api/v1/customer/identity/avatar` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/identity/avatar/route.ts` |
| DELETE | `/api/v1/customer/identity/avatar` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/identity/avatar/route.ts` |
| GET | `/api/v1/customer/identity` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/customer/identity/route.ts` |
| PATCH | `/api/v1/customer/identity` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/identity/route.ts` |
| GET | `/api/v1/customer/image-proxy` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/customer/image-proxy/route.ts` |
| GET | `/api/v1/customer/moderator-invite` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/customer/moderator-invite/route.ts` |
| POST | `/api/v1/customer/moderator-invite` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/moderator-invite/route.ts` |
| POST | `/api/v1/customer/password` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/password/route.ts` |
| GET | `/api/v1/customer/preferences` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/customer/preferences/route.ts` |
| PATCH | `/api/v1/customer/preferences` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/preferences/route.ts` |
| POST | `/api/v1/customer/product-fetch` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/product-fetch/route.ts` |
| GET | `/api/v1/customer/profile` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/customer/profile/route.ts` |
| PATCH | `/api/v1/customer/profile` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/profile/route.ts` |
| GET | `/api/v1/customer/saved-deals` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/customer/saved-deals/route.ts` |
| POST | `/api/v1/customer/saved-deals` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/saved-deals/route.ts` |
| DELETE | `/api/v1/customer/saved-deals` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/saved-deals/route.ts` |
| GET | `/api/v1/customer/session` | Public, member optional | n/a | no | - | `src/app/api/v1/customer/session/route.ts` |
| GET | `/api/v1/customer/submissions/[id]/image` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/customer/submissions/[id]/image/route.ts` |
| GET | `/api/v1/customer/submissions/[id]` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/customer/submissions/[id]/route.ts` |
| PATCH | `/api/v1/customer/submissions/[id]` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/submissions/[id]/route.ts` |
| GET | `/api/v1/customer/submissions` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/customer/submissions/route.ts` |
| POST | `/api/v1/customer/submissions` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/customer/submissions/route.ts` |
| GET | `/api/v1/deals/[slug]/comments/[id]/image` | Public | n/a | no | - | `src/app/api/v1/deals/[slug]/comments/[id]/image/route.ts` |
| PUT | `/api/v1/deals/[slug]/comments/[id]/like` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/deals/[slug]/comments/[id]/like/route.ts` |
| DELETE | `/api/v1/deals/[slug]/comments/[id]/like` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/deals/[slug]/comments/[id]/like/route.ts` |
| GET | `/api/v1/deals/[slug]/comments` | Public, member optional | n/a | yes | - | `src/app/api/v1/deals/[slug]/comments/route.ts` |
| POST | `/api/v1/deals/[slug]/comments` | Public, member optional | checked | yes | - | `src/app/api/v1/deals/[slug]/comments/route.ts` |
| DELETE | `/api/v1/deals/[slug]/notes/[id]` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/deals/[slug]/notes/[id]/route.ts` |
| GET | `/api/v1/deals/[slug]/notes` | Public, member optional | n/a | no | - | `src/app/api/v1/deals/[slug]/notes/route.ts` |
| POST | `/api/v1/deals/[slug]/notes` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/deals/[slug]/notes/route.ts` |
| GET | `/api/v1/deals/[slug]` | Public | n/a | no | - | `src/app/api/v1/deals/[slug]/route.ts` |
| POST | `/api/v1/deals/[slug]/share` | Public | MISSING | yes | - | `src/app/api/v1/deals/[slug]/share/route.ts` |
| POST | `/api/v1/deals/[slug]/view` | Public | MISSING | yes | - | `src/app/api/v1/deals/[slug]/view/route.ts` |
| GET | `/api/v1/deals/[slug]/vote` | Public | n/a | no | - | `src/app/api/v1/deals/[slug]/vote/route.ts` |
| POST | `/api/v1/deals/[slug]/vote` | Public, member optional | checked | no | - | `src/app/api/v1/deals/[slug]/vote/route.ts` |
| GET | `/api/v1/deals` | Public | n/a | no | - | `src/app/api/v1/deals/route.ts` |
| GET | `/api/v1/home-deals/new` | Public | n/a | no | - | `src/app/api/v1/home-deals/new/route.ts` |
| GET | `/api/v1/home-deals` | Public | n/a | no | - | `src/app/api/v1/home-deals/route.ts` |
| GET | `/api/v1/media/[id]` | Public | n/a | no | - | `src/app/api/v1/media/[id]/route.ts` |
| PUT | `/api/v1/messages/blocks/[handle]` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/messages/blocks/[handle]/route.ts` |
| DELETE | `/api/v1/messages/blocks/[handle]` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/messages/blocks/[handle]/route.ts` |
| GET | `/api/v1/messages/blocks` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/messages/blocks/route.ts` |
| POST | `/api/v1/messages/delivered` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/messages/delivered/route.ts` |
| GET | `/api/v1/messages/members` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/messages/members/route.ts` |
| POST | `/api/v1/messages/reports` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/messages/reports/route.ts` |
| GET | `/api/v1/messages/stream` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/messages/stream/route.ts` |
| POST | `/api/v1/messages/threads/[id]/messages` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/messages/threads/[id]/messages/route.ts` |
| POST | `/api/v1/messages/threads/[id]/read` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/messages/threads/[id]/read/route.ts` |
| GET | `/api/v1/messages/threads/[id]` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/messages/threads/[id]/route.ts` |
| PATCH | `/api/v1/messages/threads/[id]` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/messages/threads/[id]/route.ts` |
| DELETE | `/api/v1/messages/threads/[id]` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/messages/threads/[id]/route.ts` |
| POST | `/api/v1/messages/threads/[id]/typing` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/messages/threads/[id]/typing/route.ts` |
| GET | `/api/v1/messages/threads` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/messages/threads/route.ts` |
| POST | `/api/v1/messages/threads` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/messages/threads/route.ts` |
| GET | `/api/v1/messages/unread` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/messages/unread/route.ts` |
| GET | `/api/v1/messages/with/[handle]` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/messages/with/[handle]/route.ts` |
| POST | `/api/v1/mobile/auth/[provider]` | Public | MISSING | yes | - | `src/app/api/v1/mobile/auth/[provider]/route.ts` |
| POST | `/api/v1/mobile/auth/login` | Public | MISSING | no | - | `src/app/api/v1/mobile/auth/login/route.ts` |
| GET | `/api/v1/mobile/auth/session` | Signed-in member (cookie or app token) | n/a | no | - | `src/app/api/v1/mobile/auth/session/route.ts` |
| DELETE | `/api/v1/mobile/auth/session` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/mobile/auth/session/route.ts` |
| GET | `/api/v1/mobile/auth/web-session` | Public, member optional | n/a | yes | - | `src/app/api/v1/mobile/auth/web-session/route.ts` |
| GET | `/api/v1/mobile/categories` | Public | n/a | no | - | `src/app/api/v1/mobile/categories/route.ts` |
| GET | `/api/v1/mobile/config` | Public | n/a | no | - | `src/app/api/v1/mobile/config/route.ts` |
| GET | `/api/v1/mobile/deals/[slug]` | Public | n/a | no | - | `src/app/api/v1/mobile/deals/[slug]/route.ts` |
| GET | `/api/v1/mobile/deals` | Public | n/a | no | - | `src/app/api/v1/mobile/deals/route.ts` |
| GET | `/api/v1/mobile/merchants` | Public | n/a | no | - | `src/app/api/v1/mobile/merchants/route.ts` |
| POST | `/api/v1/mobile/push-tokens` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/mobile/push-tokens/route.ts` |
| DELETE | `/api/v1/mobile/push-tokens` | Signed-in member (cookie or app token) | checked | no | - | `src/app/api/v1/mobile/push-tokens/route.ts` |
| GET | `/api/v1/moderator/[...path]` | Community moderator | n/a | no | - | `src/app/api/v1/moderator/[...path]/route.ts` |
| POST | `/api/v1/moderator/[...path]` | Community moderator | checked | no | - | `src/app/api/v1/moderator/[...path]/route.ts` |
| GET | `/d/[code]` | Public | n/a | no | - | `src/app/d/[code]/route.ts` |
| GET | `/go/[dealId]` | Public | n/a | no | - | `src/app/go/[dealId]/route.ts` |
| GET | `/p/[code]` | Public | n/a | no | - | `src/app/p/[code]/route.ts` |
