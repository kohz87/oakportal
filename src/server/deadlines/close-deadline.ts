import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { filedByNote } from "@/lib/deadlines/filed-by-note";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { proposeServiceChange } from "@/server/client-services/propose-service-change";
import { findDeadlineOrThrow } from "./find-deadline-or-throw";
import { assertProofFileRecordAllowed } from "./assert-proof-file-record-allowed";
import { closeDeadlineSchema } from "./schemas";

// Closes an open deadline. Proof is required: a note, a stored file, or both. A stored file is accepted only
// when the caller uploaded it, it is an allowed type, and no other deadline already uses it.
export async function closeDeadline(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(closeDeadlineSchema, input);
  await requirePermission(ctx, "deadlines", "update");
  const scoped = getScopedDb(ctx);
  const before = await findDeadlineOrThrow(scoped, data.deadlineId);
  if (before.status !== "OPEN") throw new ConflictError("Only an open deadline can be marked as filed.");
  if (data.proofFileId) await assertProofFileRecordAllowed(ctx, scoped, before.id, data.proofFileId);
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
      "Drafted by " + (ctx.actorName ?? "agent") + ": mark " + before.milestoneKey + " deadline as filed",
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
        closedProofNote: filedByNote(before.filingResponsibility, before.filingProviderName, data.proofNote),
        closedProofFileId: data.proofFileId ?? null,
      },
    });
    if (claimed.count === 0) throw new ConflictError("Only an open deadline can be marked as filed.");
    const row = await tx.deadlineOccurrence.findFirstOrThrow({ where: { id: before.id } });
    await writeAudit(tx, ctx, {
      action: "DEADLINE_CLOSED",
      resource: "deadlines",
      resourceId: row.id,
      summary: "Marked " + row.milestoneKey + " deadline as filed with proof",
      before: { status: before.status },
      after: { status: row.status, closedProofFileId: row.closedProofFileId, hasProofNote: Boolean(data.proofNote) },
    });
    return row;
  });
}
