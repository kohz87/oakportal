import { createHash } from "node:crypto";
import { writeAudit } from "@/lib/audit/write-audit";
import { db } from "@/lib/db/client";
import { logger } from "@/lib/log/logger";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";

const FAILED_SIGN_IN_ACTOR = "Failed sign-in";

// Records the failure (the global and account slots were taken before the password check, so it is already counted). The password is never part of the summary.
// The entry goes into every active workspace the person belongs to, so each workspace's "Failed logins" card shows it, not only the oldest one.
export async function recordSignInFailure(email: string, userId: string | null, ip?: string): Promise<void> {
  const memberships = userId
    ? await db.membership.findMany({
        where: { userId, status: "ACTIVE", workspace: { status: "ACTIVE" } },
        select: { workspaceId: true },
        distinct: ["workspaceId"],
      })
    : [];
  if (!userId || memberships.length === 0) {
    // No workspace to hold an audit row: log with a hashed email so the address is not written in plain.
    const emailHash = createHash("sha256").update(email).digest("hex").slice(0, 16);
    logger.warn("Sign-in failed", { emailHash, ip });
    return;
  }
  // The person is not signed in, so the entry is written by the system; the target user is the resource id.
  await db.$transaction(async (tx) => {
    for (const { workspaceId } of memberships) {
      await writeAudit(tx, { ...makeSystemCtx(workspaceId, FAILED_SIGN_IN_ACTOR), ip }, {
        action: "SIGN_IN_FAILED",
        resource: "users",
        resourceId: userId,
        summary: "Failed sign-in attempt",
      });
    }
  });
}
