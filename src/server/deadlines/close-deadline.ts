import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { proposeServiceChange } from "@/server/client-services/propose-service-change";
import { findDeadlineOrThrow } from "./find-deadline-or-throw";
import { closeDeadlineSchema } from "./schemas";

// Closes an open deadline. Proof is required: a note, a stored file, or both.
export async function closeDeadline(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(closeDeadlineSchema, input);
  await requirePermission(ctx, "deadlines", "update");
  const scoped = getScopedDb(ctx);
  const before = await findDeadlineOrThrow(scoped, data.deadlineId);
  if (before.status !== "OPEN") throw new ConflictError("Only an open deadline can be closed.");
  if (data.proofFileId) {
    const file = await scoped.storedFile.findFirst({ where: { id: data.proofFileId }, select: { id: true } });
    if (!file) throw new ValidationError("Proof file not found.", { proofFileId: ["No such file in this workspace."] });
  }
  if (ctx.actor === "agent") {
    return proposeServiceChange(
      ctx,
      "deadlines",
      {
        operation: "CLOSE",
        deadlineId: data.deadlineId,
        proofNote: data.proofNote ?? null,
        proofFileId: data.proofFileId ?? null,
      },
      "Drafted by " + (ctx.actorName ?? "agent") + ": close " + before.milestoneKey + " deadline",
    );
  }
  return scoped.$transaction(async (tx) => {
    const now = new Date();
    const claimed = await tx.deadlineOccurrence.updateMany({
      where: { id: before.id, status: "OPEN" },
      data: {
        status: "COMPLETED",
        completedAt: now,
        completedById: ctx.userId,
        closedAt: now,
        closedByUserId: ctx.userId,
        closedProofNote: data.proofNote ?? null,
        closedProofFileId: data.proofFileId ?? null,
      },
    });
    if (claimed.count === 0) throw new ConflictError("Only an open deadline can be closed.");
    const row = await tx.deadlineOccurrence.findFirstOrThrow({ where: { id: before.id } });
    await writeAudit(tx, ctx, {
      action: "DEADLINE_CLOSED",
      resource: "deadlines",
      resourceId: row.id,
      summary: "Closed " + row.milestoneKey + " deadline with proof",
      before: { status: before.status },
      after: { status: row.status, closedProofFileId: row.closedProofFileId, hasProofNote: Boolean(row.closedProofNote) },
    });
    return row;
  });
}
