import { NotRequiredDialog } from "./NotRequiredDialog";
import { ReviewAgainButton } from "./ReviewAgainButton";

export interface BillingDispositionControlProps {
  companyId: string;
  clientServiceId: string;
  serviceName: string;
  disposition: string;
  reason: string | null;
}

// The billing disposition of one service: "Billing not required" (with its reason and a Review again button), or the
// button that sets it. Shown only to people who can update billing.
export function BillingDispositionControl({ companyId, clientServiceId, serviceName, disposition, reason }: BillingDispositionControlProps) {
  if (disposition === "NOT_REQUIRED") {
    return (
      <div className="acts">
        <span className="mut">Billing not required{reason ? ": " + reason : ""}</span>
        <ReviewAgainButton companyId={companyId} clientServiceId={clientServiceId} />
      </div>
    );
  }
  return (
    <div className="acts">
      <NotRequiredDialog companyId={companyId} clientServiceId={clientServiceId} serviceName={serviceName} />
    </div>
  );
}
