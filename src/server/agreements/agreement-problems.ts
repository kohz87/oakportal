import type { AgreementView } from "./to-agreement-view";
import { findAgreementProblems } from "./find-agreement-problems";

// What still blocks sending or activating an agreement, read from its view.
export function viewProblems(view: AgreementView): string[] {
  return findAgreementProblems(
    view.items.map((item) => ({
      serviceName: item.variantName,
      requiredFields: item.requiredFields,
      fieldValues: item.fieldValues,
      feeLines: item.feeLines.map((fee) => ({ description: fee.description, companyName: fee.companyName, amountCents: fee.amountCents, isIncluded: fee.isIncluded, hasTiers: fee.tieredPricing !== null })),
    })),
  );
}
