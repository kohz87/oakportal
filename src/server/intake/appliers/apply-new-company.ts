import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { createCompany } from "@/server/companies/create-company";
import { findCompanyClash } from "@/server/companies/find-company-clash";
import { assertApproverMay } from "./assert-approver-may";
import { buildNewCompanyInput } from "./build-new-company-input";
import { linkBizfileToNewCompany } from "./link-bizfile-to-new-company";
import type { FieldForApply, ProposalForApply } from "./intake-applier";

// Creates the company as the approving person (needs companies:create), who becomes its owner unless the proposal named one. The UEN and name are checked again here, because the
// company may have been created between the proposal and this approval. The proposal row is not read: only accepted fields count.
export async function applyNewCompany(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
  await assertApproverMay(ctx, "companies", "create", "the companies create permission");
  const input = buildNewCompanyInput(fields);
  // As on the Add company form, the owner defaults to the person creating it (the approver) when none was given.
  if (input.ownerUserId === undefined && ctx.userId) input.ownerUserId = ctx.userId;
  const clash = await findCompanyClash(ctx, { uen: String(input.uen), name: String(input.name) });
  if (clash) throw new ConflictError(clash + " Propose it again if it is still needed.");
  const created = await createCompany(ctx, input);
  await linkBizfileToNewCompany(ctx, proposal, created.id);
}
