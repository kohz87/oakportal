import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertPersonCtx } from "../assert-person-ctx";
import { reopenOccurrenceSchema } from "../schemas";
import { loadOccurrence } from "./load-occurrence";

// Puts a billed or waived occurrence back to open, clearing the billed and waiver details.
export async function reopenOccurrence(ctx: Ctx, input: unknown): Promise<void> {
  assertPersonCtx(ctx);
  await requirePermission(ctx, "billing", "update");
  const data = parseOrThrow(reopenOccurrenceSchema, input);
  await getScopedDb(ctx).$transaction(async (tx) => {
    const before = await loadOccurrence(tx, data.id);
    if (before.status !== "BILLED" && before.status !== "WAIVED") {
      throw new ConflictError("Only a billed or waived occurrence can be reopened.");
    }
    await tx.billingOccurrence.update({
      where: { id: data.id },
      data: {
        status: "OPEN",
        billedDate: null,
        markedBilledAt: null,
        markedBilledById: null,
        externalReference: null,
        waivedAt: null,
        waivedById: null,
        waiverReason: null,
      },
    });
    await writeAudit(tx, ctx, {
      action: "BILLING_OCCURRENCE_REOPENED",
      resource: "billing",
      resourceId: data.id,
      summary: "Reopened a " + before.status.toLowerCase() + " billing occurrence",
      before: { status: before.status },
      after: { status: "OPEN" },
    });
  });
}
