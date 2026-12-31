import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { mayRecordScreening } from "./may-record-screening";
import { decideContactScreeningSchema } from "./screening-schemas";

// Records what an Admin found about a possible match: somebody else, or really them. Once only, so that two people never overwrite each other.
export async function decideContactScreening(ctx: Ctx, input: unknown): Promise<{ contactId: string }> {
  await requirePermission(ctx, "contacts", "update");
  if (!(await mayRecordScreening(ctx))) throw new PermissionError("Only an Admin can decide on a possible match.");
  const { screeningId, decision, note } = parseOrThrow(decideContactScreeningSchema, input);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const found = await tx.contactScreening.findFirst({ where: { id: screeningId, outcome: "POSSIBLE_MATCH" }, select: { contactId: true } });
    if (!found) throw new NotFoundError("Screening result not found.");
    const contact = await tx.contact.findFirst({ where: { id: found.contactId, deletedAt: null }, select: { fullName: true } });
    if (!contact) throw new NotFoundError("Contact not found.");
    const { count } = await tx.contactScreening.updateMany({
      where: { id: screeningId, decision: null },
      data: { decision, decisionNote: note, decidedAt: new Date(), decidedById: ctx.userId },
    });
    if (count === 0) throw new ConflictError("Somebody has already decided on this possible match. Reload the page to see it.");
    await writeAudit(tx, ctx, {
      action: "CONTACT_SCREENING_DECIDED",
      resource: "contacts",
      resourceId: found.contactId,
      summary: (decision === "RULED_OUT" ? "Ruled out" : "Confirmed") + " a possible screening match for " + contact.fullName,
      after: { screeningId, decision },
    });
    return { contactId: found.contactId };
  });
}
