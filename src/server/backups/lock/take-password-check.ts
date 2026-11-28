import type { Ctx } from "@/lib/ctx/types";
import { consumeRateLimit } from "@/lib/auth/rate-limit/consume-rate-limit";
import { AppError } from "@/lib/errors";
import { HOUR_MS, MINUTE_MS } from "@/lib/time/ms-constants";

const RULES = [
  { suffix: "minute", limit: 5, windowMs: MINUTE_MS },
  { suffix: "hour", limit: 20, windowMs: HOUR_MS },
] as const;

// Takes one backup-password attempt for this person and for this backup (scope is the backup id, or "lock" for changing or
// removing the install-wide password): 5 a minute and 20 an hour each. Call it before any file is read or key derived,
// because every check is expensive. Refuses with 429 when a window is full. Attempts count whether or not the password is right.
export async function takePasswordCheck(ctx: Ctx, scope: string): Promise<void> {
  const keys = ["backup-password:user:" + (ctx.userId ?? "none"), "backup-password:scope:" + scope];
  for (const key of keys) {
    for (const rule of RULES) {
      if (!(await consumeRateLimit(key + ":" + rule.suffix, rule.limit, rule.windowMs))) {
        throw new AppError("Too many backup password attempts. Wait a few minutes and try again.", "RATE_LIMITED", 429);
      }
    }
  }
}
