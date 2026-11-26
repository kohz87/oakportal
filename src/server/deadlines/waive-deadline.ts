import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { proposeServiceChange } from "@/server/client-services/propose-service-change";
import { findDeadlineOrThrow } from "./find-deadline-or-throw";
import { waiveDeadlineSchema } from "./schemas";

// Waives an open deadline with a reason. Waived deadlines can be reopened.
export async function waiveDeadline(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(waiveDeadlineSchema, input);
  await requirePermission(ctx, "deadlines", "update");
  const scoped = getScopedDb(ctx);
  const before = await findDeadlineOrThrow(scoped, data.deadlineId);
  if (before.status !== "OPEN") throw new ConflictError("Only an open deadline can be waived.");
  if (ctx.actor === "agent") {
    return proposeServiceChange(
      ctx,
      "deadlines",
      { operation: "WAIVE", deadlineId: data.deadlineId, reason: data.reason },
      "Drafted by " + (ctx.actorName ?? "agent") + ": waive " + before.milestoneKey + " deadline",
    );
  }
  return scoped.$transaction(async (tx) => {
    const claimed = await tx.deadlineOccurrence.updateMany({
      where: { id: before.id, status: "OPEN" },
      data: { status: "WAIVED", waivedAt: new Date(), waivedById: ctx.userId, waiverReason: data.reason },
    });
    if (claimed.count === 0) throw new ConflictError("Only an open deadline can be waived.");
    const row = await tx.deadlineOccurrence.findFirstOrThrow({ where: { id: before.id } });
    await writeAudit(tx, ctx, {
      action: "DEADLINE_WAIVED",
      resource: "deadlines",
      resourceId: row.id,
      summary: "Waived " + row.milestoneKey + " deadline: " + data.reason,
      before: { status: before.status },
      after: { status: row.status, waiverReason: row.waiverReason },
    });
    return row;
  });
}
