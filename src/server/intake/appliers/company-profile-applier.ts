import type { ScopedTx } from "@/lib/db/scoped-types";
import { AppError } from "@/lib/errors";
import { updateCompany } from "@/server/companies/update-company";
import { assertLiveValuesUnchanged } from "./assert-live-values-unchanged";
import { fyeClearReasonForProposal } from "./fye-clear-reason-for-proposal";
import { buildCompanyProfilePatch } from "./build-company-profile-patch";
import { COMPANY_KEY_PREFIX, COMPANY_PROFILE_KEYS, keyWithin } from "./field-keys";
import type { IntakeApplier } from "./intake-applier";

// Company profile fields (name, entity type, status, dates, SSIC). The registered address has its own applier.
export const companyProfileApplier: IntakeApplier = {
  id: "company-profile",
  claimsField: (fieldKey) =>
    fieldKey.startsWith(COMPANY_KEY_PREFIX) && COMPANY_PROFILE_KEYS.includes(keyWithin(fieldKey, COMPANY_KEY_PREFIX)),
  async apply(ctx, proposal, fields, options) {
    const { companyId } = proposal;
    if (!companyId) throw new AppError("This item is not linked to a company.", "NO_COMPANY", 422);
    const patch = buildCompanyProfilePatch(fields);
    if (Object.keys(patch).length === 0) return;
    // A value saved a moment ago is never overwritten: the check is made on the locked row, in the transaction that writes. An
    // automation's write also holds its step there.
    const guard = async (tx: ScopedTx) => {
      await options?.hold?.(tx);
      await tx.$queryRaw`SELECT "id" FROM "Company" WHERE "id" = ${companyId} AND "workspaceId" = ${ctx.workspaceId} FOR NO KEY UPDATE`;
      await assertLiveValuesUnchanged(ctx, proposal, fields, tx, options?.hold !== undefined);
    };
    // An accepted proposal that clears the year end carries its own title as the reason, so the audit entry says where it came from.
    const clears = patch.financialYearEndDay === null || patch.financialYearEndMonth === null;
    await updateCompany(ctx, { companyId, ...patch, ...(clears ? { fyeClearReason: fyeClearReasonForProposal(proposal.title) } : {}) }, { guard });
  },
};
