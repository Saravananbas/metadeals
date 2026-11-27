import test from "node:test";
import assert from "node:assert/strict";
import { checkStartupEnvironment } from "../src/config/startup-check";

const good = {
  DATABASE_URL: "mysql://app:s3cret-value@127.0.0.1:3306/db",
  NEXTAUTH_URL: "https://metadeals4u.in",
  NEXTAUTH_SECRET: "a".repeat(40), AUTH_SESSION_SECRET: "b".repeat(40), AUTH_TOTP_ENCRYPTION_KEY: "c".repeat(44),
  AUTH_BOOTSTRAP_EMAIL: "admin@example.test",
  ADMIN_ALLOWED_IPS: "203.0.113.5", CSP_MODE: "enforce", ANALYTICS_CRON_SECRET: "d".repeat(30), REDIS_URL: "redis://127.0.0.1:6379/0", TRUSTED_PROXY_HOPS: "1",
};

test("a complete production environment has no errors and no warnings", () => {
  assert.deepEqual(checkStartupEnvironment(good, true), { errors: [], warnings: [] });
});

test("nothing is checked outside production", () => {
  assert.deepEqual(checkStartupEnvironment({}, false), { errors: [], warnings: [] });
});

test("missing or weak settings are reported by name, never by value", () => {
  const report = checkStartupEnvironment({ ...good, DATABASE_URL: "", NEXTAUTH_URL: "http://metadeals4u.in", NEXTAUTH_SECRET: "REPLACE_WITH_RANDOM_SECRET_AT_LEAST_32_CHARACTERS", AUTH_DISABLED_DEV: "true" }, true);
  const text = JSON.stringify(report);
  assert.match(text, /DATABASE_URL/);
  assert.match(text, /NEXTAUTH_SECRET/);
  assert.match(text, /NEXTAUTH_URL is not https/);
  assert.match(text, /AUTH_DISABLED_DEV/);
  assert.doesNotMatch(text, /s3cret-value|REPLACE_WITH_RANDOM/);
  assert.ok(report.errors.length >= 3);
});

test("secret-like NEXT_PUBLIC names are an error, and switched-off protections are warnings", () => {
  const report = checkStartupEnvironment({ ...good, NEXT_PUBLIC_API_KEY: "x", ADMIN_ALLOWED_IPS: "", CSP_MODE: "", ANALYTICS_CRON_SECRET: "short", REDIS_URL: "" }, true);
  assert.ok(report.errors.some((e) => e.includes("NEXT_PUBLIC_API_KEY")));
  for (const name of ["ADMIN_ALLOWED_IPS", "CSP_MODE", "ANALYTICS_CRON_SECRET", "REDIS_URL"]) assert.ok(report.warnings.some((w) => w.includes(name)), name);
});
