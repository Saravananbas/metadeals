import test from "node:test";
import assert from "node:assert/strict";
import * as comments from "../src/app/api/v1/deals/[slug]/comments/route";
import { GET as ready } from "../src/app/api/health/ready/route";
import { safeLocalPath } from "../src/server/customer/safe-path";

test("web-session redirect target is always a path on this site", () => {
  for (const ok of ["/", "/community", "/account?tab=deals", "/community/submit", "/deal/some-deal#comments"]) assert.equal(safeLocalPath(ok), ok);
  for (const bad of ["//evil.example", "/\\evil.example", "https://evil.example", "javascript:alert(1)", "/../../etc", "/a/../b", "evil", "/x\r\nSet-Cookie: a=b", "/ spaced", "/<script>"]) assert.equal(safeLocalPath(bad), "/", bad);
  assert.equal(safeLocalPath(null), "/");
  assert.equal(safeLocalPath(undefined), "/");
});

test("the guest comment API has no wildcard CORS and refuses cross-site posts", async () => {
  assert.equal("OPTIONS" in comments, false, "no preflight handler: other sites get no CORS approval");
  const foreign = await comments.POST(new Request("https://metadeals4u.in/api/v1/deals/x/comments", {
    method: "POST", headers: { "content-type": "application/json", origin: "https://evil.example", host: "metadeals4u.in" }, body: JSON.stringify({ content: "hi" }),
  }), { params: Promise.resolve({ slug: "x" }) });
  assert.equal(foreign.status, 403);
  assert.equal(foreign.headers.get("access-control-allow-origin"), null);
  const noOrigin = await comments.POST(new Request("https://metadeals4u.in/api/v1/deals/x/comments", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }), { params: Promise.resolve({ slug: "x" }) });
  assert.equal(noOrigin.status, 403, "a post with no Origin header is refused");
});

test("public readiness answers only ready or not, and details need the operator secret", async () => {
  const secret = "operator-secret-for-tests-0123456789";
  const saved = process.env.ANALYTICS_CRON_SECRET;
  process.env.ANALYTICS_CRON_SECRET = secret;
  try {
    const pub = await ready(new Request("http://localhost/api/health/ready"));
    assert.deepEqual(Object.keys(await pub.json()), ["status"]);
    const wrong = await ready(new Request("http://localhost/api/health/ready", { headers: { "x-cron-secret": "wrong-secret-wrong-secret-wrong" } }));
    assert.deepEqual(Object.keys(await wrong.json()), ["status"]);
    const op = await ready(new Request("http://localhost/api/health/ready", { headers: { "x-cron-secret": secret } }));
    const body = await op.json() as { checks?: unknown; requestId?: unknown };
    assert.ok(body.checks && body.requestId, "operators still see the dependency breakdown");
  } finally {
    if (saved === undefined) delete process.env.ANALYTICS_CRON_SECRET; else process.env.ANALYTICS_CRON_SECRET = saved;
  }
});
