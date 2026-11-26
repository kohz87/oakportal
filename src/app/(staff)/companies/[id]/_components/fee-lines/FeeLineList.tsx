import { BILLING_FREQUENCY_LABELS, TIMING_LABELS } from "@/server/billing/billing-constants";
import { parseTieredPricing } from "@/server/billing/tiered/parse-tiered-pricing";
import type { BillingFrequency, BillingTiming } from "@/generated/prisma/client";
import { describeFeeAmount } from "./describe-fee-amount";
import { FeeLineDialog } from "./FeeLineDialog";
import type { FeeLineListRow } from "./fee-line-types";
import { RemoveFeeLineDialog } from "./RemoveFeeLineDialog";

export interface FeeLineListProps {
  companyId: string;
  clientServiceId: string;
  lines: FeeLineListRow[];
}

// The fee lines of one client service, each with Change and Remove, and an Add fee button.
export function FeeLineList({ companyId, clientServiceId, lines }: FeeLineListProps) {
  return (
    <div className="list">
      {lines.length === 0 ? <p className="mut">No fees on this service yet.</p> : null}
      {lines.map((line) => (
        <div className="li" key={line.id}>
          <span className="a">
            <b>{line.description}</b>
            <span>
              {describeFeeAmount(line)}
              {" · "}{BILLING_FREQUENCY_LABELS[line.billingFrequency as BillingFrequency] ?? line.billingFrequency}
              {" · "}{TIMING_LABELS[line.billingTiming as BillingTiming] ?? line.billingTiming}
              {parseTieredPricing(line.tieredPricing) ? " · Priced by quantity" : ""}
            </span>
          </span>
          <FeeLineDialog companyId={companyId} clientServiceId={clientServiceId} line={line} />
          <RemoveFeeLineDialog companyId={companyId} lineId={line.id} description={line.description} />
        </div>
      ))}
      <div className="acts">
        <FeeLineDialog companyId={companyId} clientServiceId={clientServiceId} />
      </div>
    </div>
  );
}
