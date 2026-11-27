import { encode } from "next-auth/jwt";
import { getAuthEnv } from "@/config/env";
import { hashOpaqueToken } from "@/server/auth/crypto";
import { bearerOf, customerIdFromAppToken } from "@/server/customer/app-tokens";
import { customerErrorResponse } from "@/server/customer/http";
import { limitCustomerRequests } from "@/server/customer/service";
import { clientIpFromHeaders } from "@/server/client-ip";
import { safeLocalPath } from "@/server/customer/safe-path";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// 24 hours, the same as a Google or Apple sign-in on the website. The cookie is a stateless session, so it cannot be ended when the app signs out: keep it short.
const SESSION_SECONDS = 86400;

/**
 * GET /api/v1/mobile/auth/web-session?next=/path   (Authorization: Bearer <app token>)
 * Lets the app's web view (forum, post a deal, profile) share the native sign-in: the app token, sent in a header (never in the address),
 * is exchanged for the website's own customer session cookie, then the browser is sent to a path on this site.
 */
export async function GET(request: Request) {
  try {
    await limitCustomerRequests(`web-session:${clientIpFromHeaders(request.headers) ?? "unknown"}`, 60, 900);
    const token = bearerOf(request);
    if (!token) return Response.json({ error: "Please sign in to continue." }, { status: 401 });
    const customerId = await customerIdFromAppToken(token);
    const env = getAuthEnv(), secure = env.NEXTAUTH_URL.startsWith("https://");
    const jwt = await encode({ token: { customerId, remember: false }, secret: hashOpaqueToken("customer-nextauth", env.NEXTAUTH_SECRET), maxAge: SESSION_SECONDS });
    const next = safeLocalPath(new URL(request.url).searchParams.get("next"));
    const cookie = `${secure ? "__Secure-" : ""}md-customer-session=${jwt}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_SECONDS}${secure ? "; Secure" : ""}`;
    return new Response(null, { status: 302, headers: { Location: next, "Set-Cookie": cookie, "Cache-Control": "no-store" } });
  } catch (error) {
    return customerErrorResponse(error);
  }
}
