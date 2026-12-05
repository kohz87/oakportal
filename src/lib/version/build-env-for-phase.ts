import { PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD } from "next/constants";
import { makeBuildEnv } from "./make-build-env";

// The build facts for next.config.ts, worked out only when the app is being built or the dev server starts, never when a built
// server starts (its code already holds the facts from build time). Anything that goes wrong (an unreadable package.json, no
// git) gives no facts rather than stopping the start; the page then shows "unknown".
export function buildEnvForPhase(phase: string, cwd: string): Record<string, string> {
  if (phase !== PHASE_PRODUCTION_BUILD && phase !== PHASE_DEVELOPMENT_SERVER) return {};
  try {
    return makeBuildEnv(cwd);
  } catch {
    return {};
  }
}
