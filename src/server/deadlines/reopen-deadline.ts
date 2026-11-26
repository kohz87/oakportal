import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { proposeServiceChange } from "@/server/client-services/propose-service-change";
import { findDeadlineOrThrow } from "./find-deadline-or-throw";
import { deadlineIdSchema } from "./schemas";

// Reopens a completed or waived deadline and clears its proof and waiver fields (the audit entry keeps the old proof). Cancelled deadlines stay cancelled.
export async function reopenDeadline(ctx: Ctx, input: unknown) {
  const { deadlineId } = parseOrThrow(deadlineIdSchema, input);
  await requirePermission(ctx, "deadlines", "update");
  const scoped = getScopedDb(ctx);
  const before = await findDeadlineOrThrow(scoped, deadlineId);
  if (before.status !== "COMPLETED" && before.status !== "WAIVED") {
    throw new ConflictError("Only a completed or waived deadline can be reopened.");
  }
  if (ctx.actor === "agent") {
    return proposeServiceChange(
      ctx,
      "deadlines",
      { operation: "REOPEN", deadlineId },
      "Drafted by " + (ctx.actorName ?? "agent") + ": reopen " + before.milestoneKey + " deadline",
    );
  }
  return scoped.$transaction(async (tx) => {
    const claimed = await tx.deadlineOccurrence.updateMany({
      where: { id: before.id, status: { in: ["COMPLETED", "WAIVED"] } },
      data: {
        status: "OPEN",
        completedAt: null,
        completedById: null,
        closedProofNote: null,
        closedProofFileId: null,
        waivedAt: null,
        waivedById: null,
        waiverReason: null,
      },
    });
    if (claimed.count === 0) throw new ConflictError("Only a completed or waived deadline can be reopened.");
    const row = await tx.deadlineOccurrence.findFirstOrThrow({ where: { id: before.id } });
    await writeAudit(tx, ctx, {
      action: "DEADLINE_REOPENED",
      resource: "deadlines",
      resourceId: row.id,
      summary: "Reopened " + row.milestoneKey + " deadline",
      // The proof is cleared on reopen, so the audit keeps what it was.
      before: {
        status: before.status,
        completedAt: before.completedAt,
        closedProofNote: before.closedProofNote,
        closedProofFileId: before.closedProofFileId,
        waiverReason: before.waiverReason,
      },
      after: { status: row.status },
    });
    return row;
  });
}
