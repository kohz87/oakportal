import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonCtx } from "../assert-person-ctx";
import { waiveOccurrenceSchema } from "../schemas";
import { loadOccurrence } from "./load-occurrence";

// Waives an open occurrence with a reason kept in the audit log. Billed or already waived rows cannot be waived.
export async function waiveOccurrence(ctx: Ctx, input: unknown): Promise<void> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "billing", "update");
  const data = parseOrThrow(waiveOccurrenceSchema, input);
  await getScopedDb(ctx).$transaction(async (tx) => {
    const before = await loadOccurrence(tx, data.id);
    if (before.status !== "OPEN") throw new ConflictError("Only an open occurrence can be waived.");
    await tx.billingOccurrence.update({
      where: { id: data.id },
      data: { status: "WAIVED", waivedAt: new Date(), waivedById: ctx.userId, waiverReason: data.reason },
    });
    await writeAudit(tx, ctx, {
      action: "BILLING_OCCURRENCE_WAIVED",
      resource: "billing",
      resourceId: data.id,
      summary: "Waived a billing occurrence: " + data.reason,
      before: { status: before.status },
      after: { status: "WAIVED", reason: data.reason },
    });
  });
}
