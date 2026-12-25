import type { AgreementView } from "@/server/agreements/to-agreement-view";
import type { TieredPricing } from "@/server/billing/tiered/tiered-pricing-types";
import { parseAgreementFeeCents } from "./parse-agreement-fee-cents";

export type DraftFee = { id: string; companyId: string; description: string; amountText: string; currency: string; displayOrder: number; billingFrequency: string; customFrequencyLabel: string | null; billingStartDate: string; billingTiming: "PREPAID" | "POSTPAID"; postpaidTrigger: string | null; tieredPricing: TieredPricing | null; isIncluded: boolean };
export type DraftItem = { id: string; serviceVariantId: string; entityCompanyIds: string[]; startDate: string; endDate: string | null; fieldValues: Record<string, string>; fees: DraftFee[] };
export type DraftState = { agreementDate: string; effectiveDate: string; termMonths: string; items: DraftItem[] };

// The editor's state as the update action's input. Returns an error text when an amount cannot be read.
export function buildDraftPayload(view: AgreementView, state: DraftState): { payload: Record<string, unknown> } | { error: string } {
  const items: Record<string, unknown>[] = [];
  for (const [index, item] of state.items.entries()) {
    const feeLines: Record<string, unknown>[] = [];
    for (const fee of item.fees) {
      const amountCents = parseAgreementFeeCents(fee.amountText);
      if (amountCents === null) return { error: "Enter each fee as an amount in dollars, for example 2,200.00." };
      feeLines.push({ companyId: fee.companyId, description: fee.description, amountCents, currency: fee.currency, billingFrequency: fee.billingFrequency, customFrequencyLabel: fee.customFrequencyLabel, billingStartDate: fee.billingStartDate || null, billingTiming: fee.billingTiming, postpaidTrigger: fee.postpaidTrigger, tieredPricing: fee.tieredPricing, isIncluded: fee.isIncluded, displayOrder: fee.displayOrder });
    }
    items.push({ id: item.id, serviceVariantId: item.serviceVariantId, entityCompanyIds: item.entityCompanyIds, startDate: item.startDate, endDate: item.endDate, fieldValues: item.fieldValues, displayOrder: index, feeLines });
  }
  return {
    payload: {
      relatedCompanyIds: view.entities.map((entity) => entity.companyId).filter((id) => id !== view.primaryCompanyId),
      agreementDate: state.agreementDate,
      effectiveDate: state.effectiveDate || null,
      termMonths: Number(state.termMonths),
      representativeOfficerIds: view.representatives.map((rep) => rep.id),
      signerOfficerIds: view.signerOfficerIds,
      items,
    },
  };
}
