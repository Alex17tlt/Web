/** Runs once when the server starts. In production, refuse to run half-configured. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NODE_ENV !== "production" || process.env.NEXT_PHASE === "phase-production-build") return;
  const { checkProductionEnv } = await import("./lib/env-check");
  checkProductionEnv();
}