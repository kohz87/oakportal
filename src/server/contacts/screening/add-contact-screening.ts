import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { mayRecordScreening } from "./may-record-screening";
import { addContactScreeningSchema } from "./screening-schemas";

// Records what a check of a contact found. It counts for every company they belong to. Admin only.
export async function addContactScreening(ctx: Ctx, input: unknown): Promise<{ id: string }> {
  await requirePermission(ctx, "contacts", "update");
  if (!(await mayRecordScreening(ctx))) throw new PermissionError("Only an Admin can add screening results.");
  const { contactId, outcome, checkedOn, note } = parseOrThrow(addContactScreeningSchema, input);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const contact = await tx.contact.findFirst({ where: { id: contactId, deletedAt: null }, select: { fullName: true } });
    if (!contact) throw new NotFoundError("Contact not found.");
    const { id } = await tx.contactScreening.create({
      data: { workspaceId: ctx.workspaceId, contactId, outcome, checkedOn: new Date(checkedOn), note: note || null, createdById: ctx.userId! },
      select: { id: true },
    });
    await writeAudit(tx, ctx, {
      action: "CONTACT_SCREENING_ADDED",
      resource: "contacts",
      resourceId: contactId,
      summary: "Added a screening result for " + contact.fullName + ": " + (outcome === "CLEAR" ? "clear" : "possible match"),
      after: { screeningId: id, outcome, checkedOn },
    });
    return { id };
  });
}
