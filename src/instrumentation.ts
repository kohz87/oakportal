import { currentSurface } from "@/lib/surface/current-surface";
import { validateEnv } from "@/lib/env/validate-env";

// Next.js calls register() once per server start. Node runtime only.
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    validateEnv();
    await import("@/lib/validation/install-zod-messages");
    if (currentSurface() === "staff") {
      // Not awaited: the server answers meanwhile.
      const { recoverAfterCrash } = await import("@/lib/backup/recover-after-crash");
      void recoverAfterCrash();
    }
    if (currentSurface() === "staff" && process.env.SCHEDULER_ENABLED === "true") {
      const { startScheduler } = await import("@/lib/jobs/start-scheduler");
      startScheduler();
    }
  }
}
