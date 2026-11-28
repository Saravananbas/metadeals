// Full test suite for CI and local runs against a disposable database.
// Refuses to run unless the database name contains "test" (project rule: never point DB tests at development or staging).
// Needs DATABASE_URL (MariaDB, migrated) and REDIS_URL for the queue tests. Prints no values.
import { spawnSync } from "node:child_process";

const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL is required"); process.exit(2); }
const name = new URL(url).pathname.replace(/^\//, "");
if (!/test/i.test(name)) { console.error("Refusing to run: the database name must contain 'test'."); process.exit(2); }
if (!process.env.REDIS_URL) { console.error("REDIS_URL is required (queue and security-store tests)."); process.exit(2); }

const flags = Object.fromEntries(["ANALYTICS_TEST_DB", "COMMUNITY_TEST_DB", "DEAL_COMMUNITY_TEST_DB", "DISCUSSIONS_TEST_DB", "FORUM_TEST_DB", "LOGIN_TEST_DB", "ROLES_TEST_DB", "TELEGRAM_TEST_DB"].map((k) => [k, "1"]));
const r = spawnSync(
  process.execPath,
  ["--conditions=react-server", "--experimental-test-module-mocks", "--import", "tsx", "--test", "--test-force-exit", "--test-concurrency=1", "tests/*.test.ts"],
  { stdio: "inherit", env: { ...process.env, ...flags, DATABASE_PROVIDER: "mysql", NODE_ENV: "test" } },
);
process.exit(r.status ?? 1);
