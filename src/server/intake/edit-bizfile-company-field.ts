import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { createCompanySchema } from "@/server/companies/schemas";
import { asRecord } from "./as-record";
import { assertPersonDecision } from "./assert-person-decision";
import { BIZFILE_EDITABLE_FIELDS } from "./bizfile-editable-fields";
import { refillSsicDescription } from "./refill-ssic-description";
import { editFieldSchema } from "./schemas";

// Corrects one detail of a new company read from a BizFile, before the person creates it. The value must pass the same
// check createCompany applies, so Create company never meets a value it refuses. The old value stays in the audit entry. A corrected SSIC code refills its description from the workspace list.
export async function editBizfileCompanyField(ctx: Ctx, input: unknown): Promise<{ fieldId: string }> {
  const { fieldId, value } = parseOrThrow(editFieldSchema, input);
  await requirePermission(ctx, "intake", "approve");
  assertPersonDecision(ctx);
  return getScopedDb(ctx).$transaction(async (tx) => {
    const field = await tx.proposalField.findFirst({ where: { id: fieldId } });
    if (!field) throw new NotFoundError("This change was not found.");
    if (!(BIZFILE_EDITABLE_FIELDS as readonly string[]).includes(field.fieldKey)) throw new ValidationError("This detail cannot be changed here.");
    // A no-op write that takes the row lock, so an edit cannot slip in while the item is being applied.
    const locked = await tx.proposal.updateMany({ where: { id: field.proposalId, status: "PENDING", source: "BIZFILE" }, data: { status: "PENDING" } });
    if (locked.count === 0) throw new ConflictError("This item was already decided.");
    const key = field.fieldKey.slice("newCompany.".length) as "name";
    if (value === "") throw new ValidationError("Enter a value, or reject this detail.", { value: ["Enter a value, or reject this detail."] });
    parseOrThrow(createCompanySchema.pick({ [key]: true } as { name: true }), { [key]: value });
    await tx.proposalField.update({ where: { id: fieldId }, data: { incomingValue: value, label: field.label.replace(/ \(not on the BizFile.*$/, "") } });
    // The item title carries the company name, so it follows a corrected name.
    if (key === "name") {
      const proposal = await tx.proposal.findFirst({ where: { id: field.proposalId }, select: { changes: true } });
      const uen = asRecord(proposal?.changes)?.uen;
      if (typeof uen === "string") {
        await tx.proposal.update({ where: { id: field.proposalId }, data: { title: ("New company from BizFile: " + value + " (" + uen + ")").slice(0, 300) } });
      }
    }
    // A corrected SSIC code brings its description from the workspace list.
    const refilled = field.fieldKey === "newCompany.primarySsicCode" ? await refillSsicDescription(tx, field.proposalId, value) : null;
    await writeAudit(tx, ctx, {
      action: "INTAKE_FIELD_DECIDED",
      resource: "intake",
      resourceId: field.proposalId,
      summary: "Changed " + field.label + " before creating the company",
      proposalId: field.proposalId,
      before: { fieldKey: field.fieldKey, incomingValue: field.incomingValue },
      after: { fieldKey: field.fieldKey, incomingValue: value, ...(refilled !== null ? { primarySsicDescription: refilled } : {}) },
    });
    return { fieldId };
  });
}
