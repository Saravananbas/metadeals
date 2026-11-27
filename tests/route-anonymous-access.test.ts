import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { scanRoutes } from "../scripts/security/route-scan.mjs";

// Needs a Next request scope for cookies(): only next/headers is replaced, with an empty cookie jar, so every call is anonymous. No database is used.
//   node --conditions=react-server --experimental-test-module-mocks --import tsx --test tests/route-anonymous-access.test.ts   (npm run test:routes)
const canMock = typeof (mock as { module?: unknown }).module === "function";
const skip = canMock ? false : "run with --experimental-test-module-mocks (npm run test:routes)";
process.env.NEXTAUTH_SECRET ??= "test-nextauth-secret-0123456789abcdef0123";
process.env.NEXTAUTH_URL = "http://localhost:4123";
process.env.AUTH_SESSION_SECRET ??= "test-session-secret-0123456789abcdef0123";
process.env.AUTH_TOTP_ENCRYPTION_KEY ??= "dGVzdC10b3RwLWtleS1mb3ItYW5hbHl0aWNzLXRlc3Q=";
process.env.AUTH_BOOTSTRAP_EMAIL ??= "test@example.test";
delete process.env.AUTH_DISABLED_DEV;
if (canMock) mock.module("next/headers", { namedExports: { cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {}, getAll: () => [] }), headers: async () => new Headers() } });

type Row = { route: string; method: string; file: string; access: string; write: boolean };
const rows = (scanRoutes(process.cwd()) as Row[]).filter((r) => ["staff", "moderator", "member"].includes(r.access));

/** Fills `[slug]` style segments with dummy values; `[...path]` becomes a list. */
function paramsFor(route: string) {
  const params: Record<string, string | string[]> = {};
  for (const m of route.matchAll(/\[(\.\.\.)?(\w+)\]/g)) params[m[2]] = m[1] ? ["x", "y"] : "x";
  return params;
}
const urlFor = (route: string) => "http://localhost" + route.replace(/\[\.\.\.(\w+)\]/g, "x/y").replace(/\[(\w+)\]/g, "x");

// Routes whose guard is a permission check inside the handler after a session lookup; anonymous callers must still be refused.
const OK_REFUSALS = new Set([401, 403]);
// 503 is accepted for member routes when the community or messaging switch is off in the test environment: the request is still refused.
const OK_FOR_MEMBER = new Set([401, 403, 404, 503]);

test(`every staff, moderator and member handler refuses an anonymous caller (${rows.length} handlers)`, { skip }, async () => {
  const failures: string[] = [];
  for (const r of rows) {
    let mod: Record<string, unknown>;
    try { mod = await import(pathToFileURL(join(process.cwd(), r.file)).href); } catch (error) { failures.push(`${r.method} ${r.route}: module did not load (${(error as Error).message.slice(0, 80)})`); continue; }
    const handler = mod[r.method] as ((request: Request, context: { params: Promise<unknown> }) => Promise<Response>) | undefined;
    if (!handler) { failures.push(`${r.method} ${r.route}: no handler export`); continue; }
    const init: RequestInit = { method: r.method, headers: { origin: "http://localhost", host: "localhost", "content-type": "application/json" } };
    if (r.write) init.body = "{}";
    let response: Response;
    try { response = await handler(new Request(urlFor(r.route), init), { params: Promise.resolve(paramsFor(r.route)) }); }
    catch (error) { failures.push(`${r.method} ${r.route}: threw ${(error as Error).message.slice(0, 80)}`); continue; }
    const accepted = r.access === "member" ? OK_FOR_MEMBER : OK_REFUSALS;
    if (!accepted.has(response.status)) failures.push(`${r.method} ${r.route} (${r.access}): anonymous call answered ${response.status}`);
  }
  assert.deepEqual(failures, []);
});

test("a write from another site is refused before anything else (staff and member routes)", { skip }, async () => {
  const failures: string[] = [];
  for (const r of rows.filter((x) => x.write && x.access !== "moderator")) {
    const mod = await import(pathToFileURL(join(process.cwd(), r.file)).href);
    const handler = mod[r.method] as (request: Request, context: { params: Promise<unknown> }) => Promise<Response>;
    const response = await handler(new Request(urlFor(r.route), { method: r.method, headers: { origin: "https://evil.example", host: "localhost", "content-type": "application/json" }, body: "{}" }), { params: Promise.resolve(paramsFor(r.route)) });
    // 401 is also correct: with no session the caller is refused even earlier. What must never happen is a success or a server error.
    if (![401, 403, 404, 503].includes(response.status)) failures.push(`${r.method} ${r.route}: cross-site write answered ${response.status}`);
  }
  assert.deepEqual(failures, []);
});
