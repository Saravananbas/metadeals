import type { Instrumentation } from "next";

/** Runs once when the server starts: reports configuration problems by variable name (never values) so a bad setting is seen at boot, not on the first sign-in. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { checkStartupEnvironment } = await import("@/config/startup-check");
  const { logger } = await import("@/server/logging/logger");
  const report = checkStartupEnvironment(process.env, process.env.NODE_ENV === "production");
  for (const message of report.errors) logger.error({ event: "startup_environment_error" }, message);
  for (const message of report.warnings) logger.warn({ event: "startup_environment_warning" }, message);
}

export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  const { logger } = await import("@/server/logging/logger");
  // Do not log raw errors, URLs, query strings or headers: these may contain secrets.
  logger.error({
    event: "unhandled_request_error",
    route: context.routePath,
    digest: error instanceof Error && "digest" in error && typeof error.digest === "string"
      && /^[a-zA-Z0-9_-]{1,64}$/.test(error.digest) ? error.digest : undefined,
  }, "Request failed");
};
