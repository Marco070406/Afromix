import type { Instrumentation } from "next";

/** Site en ligne seulement : ni pendant le build, ni en local, ni sur les aperçus. */
const isEnabled = () =>
  process.env.NEXT_RUNTIME === "nodejs" &&
  process.env.NEXT_PHASE !== "phase-production-build" &&
  (process.env.VERCEL_ENV === "production" || process.env.ERROR_TRACKING === "1");

export async function register(): Promise<void> {
  if (!isEnabled()) return;
  const { captureConsoleErrors } = await import("@/services/monitoring/console-capture");
  captureConsoleErrors();
}

export const onRequestError: Instrumentation.onRequestError = async (error, request) => {
  if (!isEnabled()) return;
  const { captureRequestError } = await import("@/services/monitoring/console-capture");
  await captureRequestError(error, request.path);
};
