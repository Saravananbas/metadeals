import { clientIpFromHeaders } from "@/server/client-ip";
import { throttleRead } from "@/server/community/config";
import { logger } from "@/server/logging/logger";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_BYTES = 8_192;
const ALLOWED_TYPES = /^(application\/csp-report|application\/reports\+json|application\/json)\b/i;

/** Only the scheme and host of an address, so a report never stores a query string, a token, or a path with personal data. */
const originOf = (value: unknown) => {
  if (typeof value !== "string") return "";
  if (/^(inline|eval|data|blob|about|wasm-eval)/i.test(value)) return value.split(/[:;]/)[0].toLowerCase();
  try { return new URL(value).origin; } catch { return value.slice(0, 40).replace(/[^\w.:/-]/g, ""); }
};
const pathOf = (value: unknown) => { try { return typeof value === "string" ? new URL(value).pathname.slice(0, 120) : ""; } catch { return ""; } };

/**
 * Receives Content-Security-Policy violation reports from browsers (the nonce policy runs in report-only mode and blocks nothing).
 * Public by nature: browsers send no cookies and no Origin header. It is size-limited, throttled per address, writes one sanitized log line per report, and answers 204.
 */
export async function POST(request: Request) {
  try { throttleRead(`csp-report:${clientIpFromHeaders(request.headers) ?? "unknown"}`, 60); } catch { return new Response(null, { status: 204 }); }
  if (!ALLOWED_TYPES.test(request.headers.get("content-type") ?? "")) return new Response(null, { status: 204 });
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BYTES) return new Response(null, { status: 413 });
  const text = await request.text();
  if (text.length > MAX_BYTES) return new Response(null, { status: 413 });
  try {
    const parsed = JSON.parse(text) as unknown;
    const reports = (Array.isArray(parsed) ? parsed : [parsed]).slice(0, 5);
    for (const entry of reports) {
      const body = ((entry as { body?: Record<string, unknown> })?.body ?? (entry as Record<string, unknown>)["csp-report"] ?? entry) as Record<string, unknown>;
      logger.info({
        event: "csp_violation",
        directive: String(body["effective-directive"] ?? body.effectiveDirective ?? body["violated-directive"] ?? "").slice(0, 60),
        blocked: originOf(body["blocked-uri"] ?? body.blockedURL),
        page: pathOf(body["document-uri"] ?? body.documentURL),
        disposition: String(body.disposition ?? "").slice(0, 12),
      }, "CSP violation report");
    }
  } catch { /* not JSON: ignore */ }
  return new Response(null, { status: 204 });
}
