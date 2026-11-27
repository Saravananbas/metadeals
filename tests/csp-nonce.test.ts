import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NextRequest } from "next/server";
import { buildNonceCsp, generateNonce } from "../src/server/security/csp";
import { proxy } from "../src/proxy";
import { POST as report } from "../src/app/api/v1/csp-report/route";

const directive = (policy: string, name: string) => policy.split(";").map((d) => d.trim()).find((d) => d.startsWith(name + " ")) ?? "";

test("nonces are unique, unguessable and base64", () => {
  const seen = new Set(Array.from({ length: 200 }, generateNonce));
  assert.equal(seen.size, 200);
  for (const nonce of seen) assert.match(nonce, /^[A-Za-z0-9+/]{22}==$/);
});

test("the nonce policy allows scripts only by nonce, never inline or eval, outside development", () => {
  const policy = buildNonceCsp("TESTNONCE");
  const scripts = directive(policy, "script-src");
  assert.match(scripts, /'nonce-TESTNONCE'/);
  assert.match(scripts, /'strict-dynamic'/);
  assert.doesNotMatch(scripts, /'unsafe-inline'|'unsafe-eval'/);
  assert.match(directive(buildNonceCsp("N", { development: true }), "script-src"), /'unsafe-eval'/);
  for (const must of ["object-src 'none'", "base-uri 'self'", "frame-ancestors 'none'", "form-action 'self'", "report-uri /api/v1/csp-report"]) assert.ok(policy.includes(must), must);
});

test("everything the current policy allows for analytics, tag manager and video is still allowed by the nonce policy", () => {
  const current = readFileSync("next.config.ts", "utf8");
  const policy = buildNonceCsp("N");
  const hosts = [...current.matchAll(/https:\/\/[\w*.-]+/g)].map((m) => m[0]);
  assert.ok(hosts.length >= 6, "found the hosts in next.config.ts");
  for (const host of new Set(hosts)) assert.ok(policy.includes(host), `${host} is allowed today but missing from the nonce policy`);
});

test("report-only mode is off by default and sets only a report-only header with a fresh nonce when on", () => {
  const request = () => new NextRequest("http://localhost:4123/", { headers: { host: "localhost:4123" } });
  const saved = process.env.CSP_NONCE_MODE;
  try {
    delete process.env.CSP_NONCE_MODE;
    const off = proxy(request());
    assert.equal(off.headers.get("content-security-policy-report-only"), null);
    process.env.CSP_NONCE_MODE = "report-only";
    const a = proxy(request()), b = proxy(request());
    const pa = a.headers.get("content-security-policy-report-only") ?? "", pb = b.headers.get("content-security-policy-report-only") ?? "";
    assert.match(pa, /'nonce-[A-Za-z0-9+/=]+'/);
    assert.notEqual(pa, pb, "every request gets its own nonce");
    assert.equal(a.headers.get("content-security-policy"), null, "nothing is enforced");
    const api = proxy(new NextRequest("http://localhost:4123/api/v1/deals"));
    assert.equal(api.headers.get("content-security-policy-report-only"), null, "API responses are not given a page policy");
  } finally {
    if (saved === undefined) delete process.env.CSP_NONCE_MODE; else process.env.CSP_NONCE_MODE = saved;
  }
});

test("the admin address rule still decides first", () => {
  const saved = process.env.ADMIN_ALLOWED_IPS, savedHops = process.env.TRUSTED_PROXY_HOPS;
  try {
    process.env.ADMIN_ALLOWED_IPS = "203.0.113.5";
    process.env.TRUSTED_PROXY_HOPS = "1";
    const blocked = proxy(new NextRequest("https://metadeals4u.in/admin/login", { headers: { "x-forwarded-for": "198.51.100.9" } }));
    assert.equal(blocked.status, 404);
    const allowedOnes = proxy(new NextRequest("https://metadeals4u.in/admin/login", { headers: { "x-forwarded-for": "203.0.113.5" } }));
    assert.equal(allowedOnes.status, 200);
    const publicPage = proxy(new NextRequest("https://metadeals4u.in/", { headers: { "x-forwarded-for": "198.51.100.9" } }));
    assert.equal(publicPage.status, 200, "public pages are not restricted");
  } finally {
    if (saved === undefined) delete process.env.ADMIN_ALLOWED_IPS; else process.env.ADMIN_ALLOWED_IPS = saved;
    if (savedHops === undefined) delete process.env.TRUSTED_PROXY_HOPS; else process.env.TRUSTED_PROXY_HOPS = savedHops;
  }
});

test("the report endpoint accepts small reports, ignores other types and refuses big bodies", async () => {
  const send = (body: string, type = "application/csp-report", extra: Record<string, string> = {}) => report(new Request("http://localhost/api/v1/csp-report", { method: "POST", headers: { "content-type": type, ...extra }, body }));
  assert.equal((await send(JSON.stringify({ "csp-report": { "blocked-uri": "https://evil.example/x?token=secret", "document-uri": "https://metadeals4u.in/deal/a?x=1", "effective-directive": "script-src" } }))).status, 204);
  assert.equal((await send("not json")).status, 204);
  assert.equal((await send("{}", "text/html")).status, 204);
  assert.equal((await send("x".repeat(9000))).status, 413);
});
