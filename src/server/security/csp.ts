/**
 * Nonce-based Content Security Policy (report-only until the owner approves enforcing it).
 *
 * The current policy in next.config.ts allows 'unsafe-inline' scripts, which gives little protection against injected scripts. This one allows a script only
 * when it carries the per-request nonce, or was loaded by such a script ('strict-dynamic', which is how Google Tag Manager keeps loading its own tags).
 * The host names after 'strict-dynamic' are ignored by modern browsers and only matter to old ones. Switch on with CSP_NONCE_MODE=report-only.
 * Pages must render per request to carry a nonce (see the root layout), so this is off by default.
 */
const GOOGLE_ANALYTICS = ["https://www.googletagmanager.com", "https://*.google-analytics.com", "https://*.analytics.google.com"];
const YOUTUBE = ["https://www.youtube.com", "https://www.youtube-nocookie.com"];

export const CSP_REPORT_PATH = "/api/v1/csp-report";

export function generateNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function buildNonceCsp(nonce: string, options: { development?: boolean } = {}): string {
  const dev = options.development ? " 'unsafe-eval'" : "";
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://www.googletagmanager.com https://www.youtube.com https://s.ytimg.com${dev}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' ${GOOGLE_ANALYTICS.join(" ")}`,
    `frame-src ${YOUTUBE.concat("https://www.googletagmanager.com").join(" ")}`,
    "media-src 'self' https:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    `report-uri ${CSP_REPORT_PATH}`,
  ].join("; ");
}

export const cspNonceMode = () => process.env.CSP_NONCE_MODE === "report-only";
