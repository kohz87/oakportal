import { Card, EmptyState, ListRow, Pill } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { dateText } from "@/lib/labels/date-text";
import { moneyTextOrNotSet } from "./money-text-or-not-set";

export interface ChargesCardProps {
  view: CompanyView;
}

export function ChargesCard({ view }: ChargesCardProps) {
  return (
    <Card title="Charges" subtitle="Security given over the company's assets">
      {view.charges.length === 0 ? (
        <EmptyState title="No charges registered" />
      ) : (
        <div className="list">
          {view.charges.map((charge) => (
            <ListRow
              key={charge.id}
              title={charge.chargeHolderName}
              subtitle={[
                charge.chargeType ?? "Charge",
                charge.amountSecuredCents ? moneyTextOrNotSet(charge.amountSecuredCents, charge.currency) : charge.amountSecuredText,
                "registered " + dateText(charge.registrationDate),
              ]
                .filter((part) => part)
                .join(" · ")}
              right={<Pill tone={charge.isFullyDischarged ? "grey" : "amber"}>{charge.isFullyDischarged ? "Discharged" : "Active"}</Pill>}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
