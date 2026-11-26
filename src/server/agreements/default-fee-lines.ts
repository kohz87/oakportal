import type { AgreementFeeLineInput } from "./schemas";
import type { VariantFeeTemplate } from "./variant-snapshot-types";

// Fee lines for a new item: one per fee template and company covered. A template with no default amount starts at 0
// and must be priced before the agreement can be sent (see find-agreement-problems).
export function defaultFeeLines(
  templates: readonly VariantFeeTemplate[],
  entityCompanyIds: readonly string[],
  billingStartDate: string,
): AgreementFeeLineInput[] {
  const lines: AgreementFeeLineInput[] = [];
  for (const companyId of entityCompanyIds) {
    for (const template of templates) {
      lines.push({
        companyId,
        description: template.description,
        amountCents: template.defaultAmountCents === null ? 0 : Number(template.defaultAmountCents),
        currency: template.currency,
        billingFrequency: template.billingFrequency,
        customFrequencyLabel: template.customFrequencyLabel,
        billingStartDate,
        billingTiming: template.billingTiming,
        postpaidTrigger: template.postpaidTrigger,
        tieredPricing: template.tieredPricing,
        isIncluded: false,
        displayOrder: template.displayOrder,
      });
    }
  }
  return lines;
}
