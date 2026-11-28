import { AppError } from "@/lib/errors";
import { setCompanyAddress } from "@/server/companies/set-company-address";
import { assertLiveValuesUnchanged } from "./assert-live-values-unchanged";
import { COMPANY_ADDRESS_KEY } from "./field-keys";
import type { IntakeApplier } from "./intake-applier";

// The registered address. The previous address is kept as history by the company service.
export const companyAddressApplier: IntakeApplier = {
  id: "company-address",
  claimsField: (fieldKey) => fieldKey === COMPANY_ADDRESS_KEY,
  async apply(ctx, proposal, fields) {
    if (!proposal.companyId) throw new AppError("This item is not linked to a company.", "NO_COMPANY", 422);
    await assertLiveValuesUnchanged(ctx, proposal, fields);
    for (const field of fields) {
      if (field.fieldKey !== COMPANY_ADDRESS_KEY) continue;
      if (!field.incomingValue || typeof field.incomingValue !== "object") continue;
      await setCompanyAddress(ctx, {
        ...(field.incomingValue as Record<string, unknown>),
        companyId: proposal.companyId,
        addressType: "REGISTERED_OFFICE",
      });
    }
  },
};
