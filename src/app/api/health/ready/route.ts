import { timingSafeEqual } from "node:crypto";
import { isRedisConfigured } from "@/config/env";
import { checkReadiness } from "@/features/health/service";
import { databaseFailure } from "@/features/health/database-failure";
import { getDatabase } from "@/server/db/client";
import { createRedisProbe } from "@/server/redis/client";
import { logger } from "@/server/logging/logger";

export const runtime = "nodejs";

export const dynamic = "force-dynamic";

// The public answer is only ready / not ready. Which dependency is down is shown to operators who send the shared job secret (the same one as /api/health/network).
const isOperator = (request: Request) => {
  const expected = process.env.ANALYTICS_CRON_SECRET, given = request.headers.get("x-cron-secret");
  if (!expected || expected.length < 24 || !given) return false;
  const a = Buffer.from(given), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
};

export async function GET(request: Request) {
  const requestId = crypto.randomUUID();
  const result = await checkReadiness({
    database: async () => {
      try { await getDatabase().$queryRaw`SELECT 1`; } catch (error) {
        const databaseReason = databaseFailure(error);
        logger.warn({ requestId, reason: databaseReason, errorType: error instanceof Error ? error.name : "Unknown", errorMessage: error instanceof Error ? error.message.slice(0, 300) : String(error).slice(0, 300) }, "Database check failed");
        throw error;
      }
    },
    redis: async () => {
      if (!isRedisConfigured()) return;
      const client = createRedisProbe();
      try {
        await client.connect();
        await client.ping();
      } finally {
        client.disconnect();
      }
    },
  });
  if (!result.ready) logger.warn({ requestId, checks: result.checks }, "Readiness check failed");
  return Response.json(
    isOperator(request) ? { status: result.status, checks: result.checks, requestId } : { status: result.status },
    { status: result.ready ? 200 : 503, headers: { "Cache-Control": "no-store", "X-Request-Id": requestId } },
  );
}
