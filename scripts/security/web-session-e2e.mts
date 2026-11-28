// End-to-end check of the app-to-web session bridge over real HTTP, using a throwaway test account on a disposable database.
// Usage (server and script must use the SAME disposable database, whose name contains "test"):
//   DATABASE_URL=mysql://.../metadeals_test DATABASE_PROVIDER=mysql npx next dev -p 4124
//   BASE_URL=http://localhost:4124 node --conditions=react-server --import tsx scripts/security/web-session-e2e.mts
// Prints PASS/FAIL per step. No secret or token value is printed.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { getDatabase } from "../../src/server/db/client";
import { issueAppToken } from "../../src/server/customer/app-tokens";

const base = process.env.BASE_URL ?? "http://localhost:4124";
const dbName = new URL(process.env.DATABASE_URL ?? "mysql://x/none").pathname;
if (!/test/i.test(dbName)) throw new Error("Refusing to run: DATABASE_URL must point at a disposable database whose name contains 'test'.");

const db = getDatabase();
const email = `e2e-${randomBytes(4).toString("hex")}@example.test`;
let failed = 0;
async function step(name: string, fn: () => Promise<void>) {
  try { await fn(); console.log(`PASS ${name}`); } catch (error) { failed++; console.log(`FAIL ${name}: ${(error as Error).message}`); }
}
const get = (path: string, headers: Record<string, string> = {}) => fetch(base + path, { redirect: "manual", headers });
const sessionCookie = (res: Response) => (res.headers.get("set-cookie") ?? "").split(";")[0];
const sessionUser = async (cookie: string) => ((await (await get("/api/v1/customer/session", { cookie })).json()) as { user?: { id?: string } | null }).user?.id;

const customer = await db.customer.create({ data: { name: "E2E Test", email, emailVerifiedAt: new Date() } });
const { token } = await issueAppToken(customer.id, "e2e");
let cookie = "";

try {
  await step("no token is refused (401)", async () => assert.equal((await get("/api/v1/mobile/auth/web-session")).status, 401));
  await step("bad token is refused (401)", async () => assert.equal((await get("/api/v1/mobile/auth/web-session", { authorization: "Bearer mdt_notreal" })).status, 401));
  await step("token in the address is ignored (401)", async () => assert.equal((await get(`/api/v1/mobile/auth/web-session?token=${token}`)).status, 401));
  await step("valid token: 302 to a local path with a 24-hour HttpOnly cookie", async () => {
    const res = await get("/api/v1/mobile/auth/web-session?next=/account", { authorization: `Bearer ${token}` });
    assert.equal(res.status, 302);
    assert.equal(res.headers.get("location"), "/account");
    const setCookie = res.headers.get("set-cookie") ?? "";
    assert.match(setCookie, /md-customer-session=/);
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Lax/i);
    assert.match(setCookie, /Max-Age=86400(;|$)/);
    assert.ok(!(res.headers.get("location") ?? "").includes(token), "token must not appear in the redirect");
    assert.equal(res.headers.get("cache-control"), "no-store");
    cookie = sessionCookie(res);
  });
  for (const evil of ["//evil.example", "https://evil.example", "/\\evil.example", "/../etc", "javascript:alert(1)"]) {
    await step(`unsafe next "${evil}" falls back to /`, async () => {
      const res = await get(`/api/v1/mobile/auth/web-session?next=${encodeURIComponent(evil)}`, { authorization: `Bearer ${token}` });
      assert.equal(res.status, 302);
      assert.equal(res.headers.get("location"), "/");
    });
  }
  await step("the cookie opens a web session for the same member", async () => assert.equal(await sessionUser(cookie), customer.id));
  await step("a refused request carries no session cookie", async () => assert.equal(sessionCookie(await get("/api/v1/mobile/auth/web-session")), ""));
  await step("disabling the account ends the web session immediately", async () => {
    await db.customer.update({ where: { id: customer.id }, data: { disabledAt: new Date() } });
    assert.equal(await sessionUser(cookie), undefined);
  });
  await step("a disabled account cannot start a new session", async () => assert.equal((await get("/api/v1/mobile/auth/web-session", { authorization: `Bearer ${token}` })).status, 401));
  await step("a signed-out (revoked) app token cannot start a session", async () => {
    await db.customer.update({ where: { id: customer.id }, data: { disabledAt: null } });
    await db.customerAppToken.updateMany({ where: { customerId: customer.id }, data: { revokedAt: new Date() } });
    assert.equal((await get("/api/v1/mobile/auth/web-session", { authorization: `Bearer ${token}` })).status, 401);
  });
} finally {
  await db.customerAppToken.deleteMany({ where: { customerId: customer.id } });
  await db.customer.delete({ where: { id: customer.id } });
  await db.$disconnect();
}
console.log(failed ? `${failed} step(s) FAILED` : "all steps passed");
process.exit(failed ? 1 : 0);
