// Reads every route handler under src/app and describes how each HTTP method is protected, from the source text.
// Used by scripts/security/route-inventory.mjs (writes the inventory) and tests/route-security.test.ts (fails when a route is unprotected or unclassified).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (name === "route.ts") out.push(path);
  }
  return out;
}

/** "src/app/api/v1/deals/[slug]/route.ts" -> "/api/v1/deals/[slug]" */
export const routeOf = (root, file) => "/" + relative(join(root, "src", "app"), file).split(sep).join("/").replace(/\/route\.ts$/, "");

function exportedMethods(source) {
  const found = [];
  const re = /^export\s+(?:async\s+function|function|const)\s+(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/gm;
  let m;
  while ((m = re.exec(source))) found.push({ method: m[1], index: m.index });
  // `export { handler as GET, handler as POST }`
  for (const m2 of source.matchAll(/^export\s*\{([^}]*)\}/gm)) for (const part of m2[1].split(",")) { const a = /\bas\s+(\w+)/.exec(part); if (a && METHODS.includes(a[1])) found.push({ method: a[1], index: m2.index }); }
  found.sort((a, b) => a.index - b.index);
  return found.map((f, i) => ({ method: f.method, body: source.slice(f.index, i + 1 < found.length ? found[i + 1].index : source.length) }));
}

const has = (text, re) => re.test(text);

/** What guards one method. `scope` is the method's own code; `file` is the whole file, used when the method only forwards to a helper. */
const OPTIONAL_STAFF = new Set(["POST /api/auth/logout", "GET /api/auth/session", "GET /api/v1/media/[id]"]);

function classify(method, route, scope, file) {
  const local = (re) => has(scope, re) || (!/\w\(/.test(scope.replace(/^export[^\n]*\n?/, "").slice(0, 200)) && has(file, re));
  const wrapped = (re) => has(scope, re) || has(file, re);
  let access;
  if (wrapped(/ANALYTICS_CRON_SECRET|CRON_SECRET/)) access = "operator-secret";
  else if (wrapped(/secret_token|x-telegram-bot-api-secret-token|webhook/i) && wrapped(/signature|secret/i) && /telegram/i.test(file)) access = "provider-signature";
  else if (local(/\bmoderatorApi\(/)) access = "moderator";
  else if (local(/\badminApi\(|\bauthorize\(|\bassertDealPermission\b|\brequirePermission\(|\bgetCurrentAuthContext\(|\brequireStaff/)) access = "staff";
  else if (local(/\bcustomerApi\(|\bcommunityWrite\(|\brequireCustomerId\(/)) access = "member";
  else if (local(/\bcommunityRead\(/)) access = "public-or-member";
  else if (local(/\bgetServerSession\(|\bviewerId\(|\bcustomerIdFromAppToken\(|\bbearerOf\(/)) access = "member-or-public";
  else access = "public";
  // These read the staff session only to decide what to show (or to end it), and answer an anonymous caller normally.
  if (OPTIONAL_STAFF.has(`${method} ${route}`)) access = "public";
  const write = method !== "GET" && method !== "HEAD" && method !== "OPTIONS";
  const origin = !write ? "n/a" : (local(/\bcustomerApi\(|\bcommunityWrite\(|\badminApi\(|\bmoderatorApi\(|\bassertSameOrigin\(|\brequireSameOrigin\(/) || wrapped(/assertSameOrigin|requireSameOrigin/)) ? "checked" : (access === "operator-secret" || access === "provider-signature" ? "n/a (secret)" : "MISSING");
  const rateLimited = wrapped(/limit\w*\(|throttle\w*\(|communityRead\(|rateLimit\w*\(|bumpCustomerCounter|\bincr\(/i);
  return { access, origin, rateLimited, write };
}

export function scanRoutes(root = process.cwd()) {
  const rows = [];
  for (const file of walk(join(root, "src", "app")).sort()) {
    const source = readFileSync(file, "utf8");
    const route = routeOf(root, file);
    for (const { method, body } of exportedMethods(source)) rows.push({ route, method, file: relative(root, file).split(sep).join("/"), ...classify(method, route, body, source) });
  }
  return rows;
}

export const routeFiles = (root = process.cwd()) => walk(join(root, "src", "app")).length;
