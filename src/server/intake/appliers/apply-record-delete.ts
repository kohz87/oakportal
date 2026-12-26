import type { Ctx } from "@/lib/ctx/types";
import { AppError, ValidationError } from "@/lib/errors";
import { shownCode } from "@/lib/labels/shown-code";
import { archivePartial } from "@/server/templates/archive-partial";
import { moveToBin } from "@/server/templates/clear/move-to-bin";
import { softDeleteCompany } from "@/server/companies/soft-delete-company";
import { deleteVaultDocument } from "@/server/vault/delete-vault-document";
import { DELETE_REASON_KEY, DELETE_RECORD_KEY } from "./agency-field-keys";
import { assertApproverMay } from "./assert-approver-may";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { readAcceptedValue } from "./read-accepted-value";
import { readChangeValue } from "./read-change-value";
import { DELETE_KIND_RESOURCE, RECORD_DELETE_KINDS, type RecordDeleteKind } from "./record-delete-kinds";

// Moves the record to the recycle bin as the approving person (needs the delete permission of its resource). The record field must
// be accepted; the reason is optional. Only the soft-delete services are called, so nothing here purges or restores.
export async function applyRecordDelete(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
  if (readAcceptedValue(fields, DELETE_RECORD_KEY) === undefined) {
    throw new ValidationError("Accept the record to move it to the recycle bin.");
  }
  const kind = readChangeValue(proposal.changes, "kind");
  const id = readChangeValue(proposal.changes, "id");
  if (!(RECORD_DELETE_KINDS as readonly unknown[]).includes(kind) || typeof id !== "string") {
    throw new AppError("This delete proposal has no details to apply.", "CHANGES_INVALID", 422);
  }
  const bin = kind as RecordDeleteKind;
  const resource = DELETE_KIND_RESOURCE[bin];
  await assertApproverMay(ctx, resource, "delete", "the " + shownCode(resource) + " delete permission");
  const reasonValue = readAcceptedValue(fields, DELETE_REASON_KEY);
  const reason = typeof reasonValue === "string" ? reasonValue : undefined;
  switch (bin) {
    case "company":
      await softDeleteCompany(ctx, { companyId: id, reason });
      return;
    case "vault":
      await deleteVaultDocument(ctx, { documentId: id, reason });
      return;
    case "template":
      await moveToBin(ctx, { templateIds: [id] });
      return;
    case "partial":
      await archivePartial(ctx, id);
      return;
  }
}
