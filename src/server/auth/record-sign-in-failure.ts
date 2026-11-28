import { createHash } from "node:crypto";
import { writeAudit } from "@/lib/audit/write-audit";
import { db } from "@/lib/db/client";
import { logger } from "@/lib/log/logger";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { firstActiveCtx } from "@/lib/workspace/first-active-ctx";

const FAILED_SIGN_IN_ACTOR = "Failed sign-in";

// Records the failure (the global and account slots were taken before the password check, so it is already counted). The password is never part of the summary.
export async function recordSignInFailure(email: string, userId: string | null, ip?: string): Promise<void> {
  const ctx = userId ? await firstActiveCtx(userId) : null;
  if (!userId || !ctx) {
    // No workspace to hold an audit row: log with a hashed email so the address is not written in plain.
    const emailHash = createHash("sha256").update(email).digest("hex").slice(0, 16);
    logger.warn("Sign-in failed", { emailHash, ip });
    return;
  }
  // The person is not signed in, so the entry is written by the system; the target user is the resource id.
  const systemCtx = { ...makeSystemCtx(ctx.workspaceId, FAILED_SIGN_IN_ACTOR), ip };
  await db.$transaction((tx) =>
    writeAudit(tx, systemCtx, {
      action: "SIGN_IN_FAILED",
      resource: "users",
      resourceId: userId,
      summary: "Failed sign-in attempt",
    }),
  );
}
