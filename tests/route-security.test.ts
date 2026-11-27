import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { scanRoutes, routeFiles } from "../scripts/security/route-scan.mjs";

type Row = { route: string; method: string; file: string; access: string; origin: string; rateLimited: boolean; write: boolean };
const rows = scanRoutes(process.cwd()) as Row[];
const key = (r: Row) => `${r.method} ${r.route}`;
const source = (file: string) => readFileSync(join(process.cwd(), file), "utf8");
const anonymous = (r: Row) => ["public", "public-or-member", "member-or-public"].includes(r.access);

/** Routes that may be reached without signing in. A new unguarded route fails the test until it is classified here, with the reason. */
const PUBLIC_POLICY: Array<[RegExp, string]> = [
  [/^GET \/api\/health$/, "liveness probe"],
  [/^GET \/api\/health\/(ready|network)$/, "readiness: the public answer is ready or not ready only; details need the operator secret"],
  [/^GET \/api\/auth\/session$/, "staff session check: answers only whether a session exists"],
  [/^(GET|POST) \/api\/auth\/\[\.\.\.nextauth\]$/, "next-auth endpoints (own CSRF token and rate limits)"],
  [/^POST \/api\/auth\/(login|logout|password-reset\/(request|confirm|temp-change)|setup\/(start|complete))$/, "staff sign-in entry points: same-origin check, MFA code, lockout in src/server/auth"],
  [/^GET \/api\/v1\/(catalog|deals|home-deals|home-deals\/new|deals\/\[slug\]|media\/\[id\]|avatars\/\[handle\])$/, "public catalog and media reads"],
  [/^GET \/api\/v1\/deals\/\[slug\]\/(comments|comments\/\[id\]\/image)$/, "public comment reads"],
  [/^POST \/api\/v1\/deals\/\[slug\]\/(view|share)$/, "anonymous counters, per-address throttle"],
  [/^POST \/api\/v1\/analytics\/collect$/, "analytics beacon: same-origin, 4 KB cap, bot and throttle rules"],
  [/^GET \/api\/v1\/customer\/(auth-options|session)$/, "which sign-in methods exist; session probe"],
  [/^GET \/api\/v1\/mobile\/(categories|config|deals|deals\/\[slug\]|merchants)$/, "public app catalog"],
  [/^POST \/api\/v1\/mobile\/auth\/(login|\[provider\])$/, "native sign-in: no cookies, bearer tokens, lockout and limits in src/server/customer"],
  [/^GET \/api\/v1\/mobile\/auth\/web-session$/, "bearer token exchanged for a 24 hour web session cookie; rate limited"],
  [/^POST \/api\/telegram\/webhook$/, "provider signature checked"],
  [/^POST \/api\/cron\/analytics-rollup$/, "operator secret"],
  [/^GET \/(go\/\[dealId\]|d\/\[code\]|p\/\[code\])$/, "affiliate and short-link redirects"],
  [/^GET \/api\/v1\/community\/(feed|overview|discussions|announcements|communities|communities\/\[slug\]|profiles\/\[handle\]|posts\/\[ref\]|posts\/\[ref\]\/comments|mentions|images\/\[id\])$/, "public community reads, throttled"],
  [/^POST \/api\/v1\/community\/posts\/\[ref\]\/view$/, "anonymous view counter, throttled per address"],
  [/^POST \/api\/v1\/csp-report$/, "browser CSP violation reports: no cookies or Origin; 8 KB cap, throttled, sanitized log line only"],
  [/^POST \/api\/v1\/customer\/\[action\]$/, "sign-up and account entry points: same-origin check, limits and lockout in src/server/customer/service.ts"],
  [/^POST \/api\/v1\/deals\/\[slug\]\/comments$/, "a signed-in member is required inside the handler (guests get 401); origin check and rate limit"],
  [/^GET \/api\/v1\/deals\/\[slug\]\/(notes|vote)$/, "public deal notes and vote counts"],
  [/^POST \/api\/v1\/deals\/\[slug\]\/vote$/, "anonymous votes by design (one per browser cookie); origin check, limits per member, browser and address"],
];

/** Writes that do not check the Origin header, and the proof that they are protected another way. */
const ORIGIN_EXCEPTIONS: Array<[RegExp, string, RegExp, string]> = [
  [/^POST \/api\/auth\/\[\.\.\.nextauth\]$/, "src/server/customer/options.ts", /NEXTAUTH_SECRET/, "next-auth CSRF token"],
  [/^POST \/api\/v1\/(deals\/\[slug\]\/(view|share)|community\/posts\/\[ref\]\/view)$/, "src/server/community/config.ts", /throttleRead/, "anonymous counters with no session effect, throttled"],
  [/^POST \/api\/v1\/mobile\/auth\/(login|\[provider\])$/, "src/server/customer/service.ts", /bumpCustomerCounter\("login-ip:/, "native clients send no Origin and no cookies; limits in the service"],
  [/^POST \/api\/v1\/csp-report$/, "src/app/api/v1/csp-report/route.ts", /throttleRead/, "browsers send CSP reports without cookies or Origin; throttled and size-limited"],
];

/** Anonymous writes without a route-level limiter, and where the limit lives. */
const RATE_LIMIT_PROOF: Array<[RegExp, string, RegExp]> = [
  [/^POST \/api\/auth\//, "src/server/auth/service.ts", /authRateLimit/],
  [/^POST \/api\/v1\/analytics\/collect$/, "src/server/analytics/collector.ts", /throttle/i],
  [/^POST \/api\/v1\/mobile\/auth\/login$/, "src/server/customer/service.ts", /bumpCustomerCounter\("login-ip:/],
  [/^POST \/api\/v1\/deals\/\[slug\]\/vote$/, "src/server/deals/votes.ts", /deal-vote:ip:/],
];

test("every route file is scanned and every anonymous handler is classified", () => {
  assert.ok(routeFiles(process.cwd()) >= 138, "route files found");
  assert.ok(rows.length >= 193, "method handlers found");
  const unclassified = rows.filter(anonymous).filter((r) => !PUBLIC_POLICY.some(([re]) => re.test(key(r))));
  assert.deepEqual(unclassified.map(key), [], "These handlers are reachable without signing in and are not in PUBLIC_POLICY: protect them or classify them with a reason.");
});

test("every write checks the request origin, or has a documented alternative that exists in the source", () => {
  const bad: string[] = [];
  for (const r of rows.filter((x) => x.write && x.origin === "MISSING")) {
    const exception = ORIGIN_EXCEPTIONS.find(([re]) => re.test(key(r)));
    if (!exception) bad.push(`${key(r)}: no origin check and no exception`);
    else if (!exception[2].test(source(exception[1]))) bad.push(`${key(r)}: the claimed protection (${exception[3]}) was not found in ${exception[1]}`);
  }
  assert.deepEqual(bad, []);
});

test("anonymous writes are rate limited, in the route or in a service whose limiter exists in the source", () => {
  const bad: string[] = [];
  for (const r of rows.filter((x) => x.write && anonymous(x) && !x.rateLimited)) {
    const proof = RATE_LIMIT_PROOF.find(([re]) => re.test(key(r)));
    if (!proof) bad.push(`${key(r)}: no rate limit`);
    else if (!proof[2].test(source(proof[1]))) bad.push(`${key(r)}: limiter not found in ${proof[1]}`);
  }
  assert.deepEqual(bad, []);
});

test("staff-only and moderator routes are never classified as public", () => {
  for (const r of rows.filter((x) => /^\/api\/(v1\/)?admin\b|^\/admin\b|^\/api\/v1\/moderator/.test(x.route))) {
    assert.notEqual(r.access, "public", `${key(r)} must require staff or moderator access`);
  }
});
