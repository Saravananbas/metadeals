// Regenerates docs/security/API_SECURITY_INVENTORY.md from the route source: node scripts/security/route-inventory.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { scanRoutes, routeFiles } from "./route-scan.mjs";

const root = process.cwd();
const rows = scanRoutes(root);
const permissions = (file) => [...new Set([...readFileSync(file, "utf8").matchAll(/["']((?:deal|merchant|affiliate|account|audit|analytics|community|mod|announcement|user|category|scraper|youtube|bank)(?::[a-z-]+){1,2})["']/g)].map((m) => m[1]))].slice(0, 6).join(", ");
const label = { staff: "Staff session (role/permission checked in the handler)", moderator: "Community moderator", member: "Signed-in member (cookie or app token)", "public-or-member": "Public, member optional", "member-or-public": "Public, member optional", public: "Public", "operator-secret": "Operator secret header", "provider-signature": "Provider signature" };
const count = (key) => Object.entries(rows.reduce((a, r) => ({ ...a, [r[key]]: (a[r[key]] ?? 0) + 1 }), {}));
const lines = [
  "# API security inventory",
  "",
  `Generated from the source by \`node scripts/security/route-inventory.mjs\` (do not edit by hand). ${routeFiles(root)} route files, ${rows.length} method handlers.`,
  "`npm test` runs `tests/route-security.test.ts`, which fails when a route is added without being classified, a write has no origin check, or an anonymous call to a protected route does not answer 401/403.",
  "",
  "## How to read it",
  "- **Access** is what the code does for that method: Staff = staff session via `adminApi`/`authorize` (the handler then checks the role or permission; `Permissions seen` lists the permission names in the file). Member = `customerApi`/`communityWrite` (cookie session with same-origin check on writes, or an app Bearer token, which ignores cookies). Public = no sign-in.",
  "- **Origin check** = a write (POST/PUT/PATCH/DELETE) refuses a request whose Origin is not this site. Bearer-token and operator-secret calls cannot be forged by a browser, so they carry no origin check by design.",
  "- **Rate limit** = the route or a helper it calls limits requests (a per-address or per-account counter). Login, password and lockout limits live in the services (`src/server/auth`, `src/server/customer/service.ts`).",
  "",
  "## Summary",
  `Access: ${count("access").map(([k, v]) => `${label[k] ?? k} ${v}`).join("; ")}.`,
  `Writes without an origin check: ${rows.filter((r) => r.write && r.origin === "MISSING").map((r) => `${r.method} ${r.route}`).join("; ") || "none"}.`,
  "",
  "| Method | Route | Access | Origin check (writes) | Rate limit | Permissions seen | Source |",
  "|---|---|---|---|---|---|---|",
  ...rows.map((r) => `| ${r.method} | \`${r.route}\` | ${label[r.access] ?? r.access} | ${r.origin} | ${r.rateLimited ? "yes" : "no"} | ${r.access === "staff" ? permissions(r.file) || "-" : "-"} | \`${r.file}\` |`),
  "",
];
writeFileSync("docs/security/API_SECURITY_INVENTORY.md", lines.join("\n"));
console.log(`wrote docs/security/API_SECURITY_INVENTORY.md (${rows.length} handlers)`);
