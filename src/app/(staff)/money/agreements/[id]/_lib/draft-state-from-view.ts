import type { AgreementView } from "@/server/agreements/to-agreement-view";
import type { DraftState } from "@/app/(staff)/money/agreements/_lib/build-draft-payload";

// The editor's starting state: the saved draft. Required fields are listed even when still blank.
export function draftStateFromView(view: AgreementView): DraftState {
  return {
    agreementDate: view.agreementDate,
    effectiveDate: view.effectiveDate ?? "",
    termMonths: String(view.termMonths),
    items: view.items.map((item) => {
      const fieldValues: Record<string, string> = { ...item.fieldValues };
      for (const field of item.requiredFields) fieldValues[field.key] ??= "";
      return {
        id: item.id,
        serviceVariantId: item.serviceVariantId,
        entityCompanyIds: item.entityCompanyIds,
        startDate: item.startDate,
        endDate: item.endDate,
        fieldValues,
        fees: item.feeLines.map((fee) => ({
          id: fee.id,
          companyId: fee.companyId,
          description: fee.description,
          amountText: (fee.amountCents / 100).toFixed(2),
          currency: fee.currency,
          displayOrder: fee.displayOrder,
          billingFrequency: fee.billingFrequency,
          customFrequencyLabel: fee.customFrequencyLabel,
          billingStartDate: fee.billingStartDate,
          billingTiming: fee.billingTiming,
          postpaidTrigger: fee.postpaidTrigger,
          tieredPricing: fee.tieredPricing,
          isIncluded: fee.isIncluded,
        })),
      };
    }),
  };
}
