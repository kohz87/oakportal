import { AppError } from "@/lib/errors";
import { updateCompany } from "@/server/companies/update-company";
import { assertLiveValuesUnchanged } from "./assert-live-values-unchanged";
import { buildCompanyProfilePatch } from "./build-company-profile-patch";
import { COMPANY_KEY_PREFIX, COMPANY_PROFILE_KEYS, keyWithin } from "./field-keys";
import type { IntakeApplier } from "./intake-applier";

// Company profile fields (name, entity type, status, dates, SSIC). The registered address has its own applier.
export const companyProfileApplier: IntakeApplier = {
  id: "company-profile",
  claimsField: (fieldKey) =>
    fieldKey.startsWith(COMPANY_KEY_PREFIX) && COMPANY_PROFILE_KEYS.includes(keyWithin(fieldKey, COMPANY_KEY_PREFIX)),
  async apply(ctx, proposal, fields) {
    if (!proposal.companyId) throw new AppError("This item is not linked to a company.", "NO_COMPANY", 422);
    const patch = buildCompanyProfilePatch(fields);
    if (Object.keys(patch).length === 0) return;
    await assertLiveValuesUnchanged(ctx, proposal, fields);
    await updateCompany(ctx, { companyId: proposal.companyId, ...patch });
  },
};
