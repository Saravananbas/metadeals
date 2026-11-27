import { authEnvSchema, databaseEnvSchema, redisEnvSchema } from "./env-schema";

type Source = Record<string, string | undefined>;
export type StartupReport = { errors: string[]; warnings: string[] };

const PLACEHOLDER = /REPLACE_|CHANGE_?ME|YOUR_|XXXXX|<generate/i;
const SECRET_NAME = /SECRET|PASSWORD|TOKEN|PRIVATE|API_?KEY|CREDENTIAL/i;

const namesOf = (schema: { safeParse: (value: Source) => { success: boolean; error?: { issues: Array<{ path: PropertyKey[] }> } } }, env: Source) => {
  const result = schema.safeParse(env);
  return result.success ? [] : [...new Set((result.error?.issues ?? []).map((issue) => issue.path.map(String).join(".")))];
};

/**
 * Checks the production environment once, when the server starts. It reports variable NAMES only, never values.
 * Errors mean something is wrong now; warnings are protections that are switched off. The server keeps running either way:
 * stopping the public site because an optional setting is missing would be worse than the setting.
 */
export function checkStartupEnvironment(env: Source, production: boolean): StartupReport {
  const errors: string[] = [], warnings: string[] = [];
  if (!production) return { errors, warnings };

  const bad = [...namesOf(databaseEnvSchema, env), ...namesOf(authEnvSchema, env), ...(env.REDIS_URL?.trim() ? namesOf(redisEnvSchema, env) : [])];
  if (bad.length) errors.push(`Missing or invalid: ${bad.join(", ")}`);

  const placeholders = Object.keys(env).filter((name) => SECRET_NAME.test(name) && env[name] && PLACEHOLDER.test(env[name]!));
  if (placeholders.length) errors.push(`Still a placeholder value: ${placeholders.join(", ")}`);

  const exposed = Object.keys(env).filter((name) => name.startsWith("NEXT_PUBLIC_") && SECRET_NAME.test(name));
  if (exposed.length) errors.push(`Secret-like names would be sent to every browser: ${exposed.join(", ")}`);

  if (env.NEXTAUTH_URL && !env.NEXTAUTH_URL.startsWith("https://")) errors.push("NEXTAUTH_URL is not https: session cookies would not be marked Secure");
  if (env.AUTH_DISABLED_DEV === "true") errors.push("AUTH_DISABLED_DEV is true (the code ignores it in production, but it must not be set)");
  if (env.AUTH_BOOTSTRAP_ENABLED === "true") warnings.push("AUTH_BOOTSTRAP_ENABLED is true: turn it off after the first administrator exists");

  if (!env.ADMIN_ALLOWED_IPS?.trim()) warnings.push("ADMIN_ALLOWED_IPS is empty: the admin pages are reachable from any address");
  if (env.CSP_MODE !== "enforce") warnings.push("CSP_MODE is not enforce: the content security policy only reports");
  if (!env.ANALYTICS_CRON_SECRET || env.ANALYTICS_CRON_SECRET.length < 24) warnings.push("ANALYTICS_CRON_SECRET is missing or shorter than 24 characters: the nightly job and operator checks are off");
  if (!env.REDIS_URL?.trim()) warnings.push("REDIS_URL is not set: rate limits live in each process and reset on restart");
  const hops = Number(env.TRUSTED_PROXY_HOPS ?? 1);
  if (!Number.isInteger(hops) || hops < 0 || hops > 5) warnings.push("TRUSTED_PROXY_HOPS is not a small whole number: client addresses may be read wrongly");
  return { errors, warnings };
}
