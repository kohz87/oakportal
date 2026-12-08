import { writeAudit } from "@/lib/audit/write-audit";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { db } from "@/lib/db/client";
import { logger } from "@/lib/log/logger";

// Why a Microsoft sign-in was refused. Fixed words only: they go into the audit log, never a token, code or Microsoft's own text.
export type MicrosoftRefusal =
  | "not switched on"
  | "set up differently in two workspaces"
  | "not on an https address"
  | "too many attempts"
  | "state or cookie did not match"
  | "Microsoft returned an error"
  | "settings changed during sign-in"
  | "code or id token refused"
  | "guest account"
  | "sign-in could not be completed"
  | "no matching staff member"
  | "staff member is not active"
  | "linked to another Microsoft account";

// Writes the refusal to the audit log of each workspace that has sign-in on (SIGN_IN_FAILED, written by the system, so the "Failed logins"
// card shows it). With no such workspace it is logged without a person's details. Never throws: a refusal must still reach the person.
export async function refuseMicrosoftSignIn(workspaceIds: string[], reason: MicrosoftRefusal, ip?: string, userId?: string): Promise<void> {
  try {
    if (workspaceIds.length === 0) {
      logger.warn("Microsoft sign-in refused", { reason, ip });
      return;
    }
    await db.$transaction(async (tx) => {
      for (const workspaceId of workspaceIds) {
        await writeAudit(tx, { ...makeSystemCtx(workspaceId, "Failed sign-in"), ip }, {
          action: "SIGN_IN_FAILED",
          resource: "users",
          resourceId: userId,
          summary: "Failed sign-in attempt with Microsoft: " + reason,
        });
      }
    });
  } catch {
    logger.warn("Microsoft sign-in refusal could not be written", { reason });
  }
}
