import { ButtonLink, Card, KeyValue } from "@/components/ui";
import { TaskMoreMenu } from "../../../tasks/_components/TaskMoreMenu";
import type { CompanyView } from "./company-view";
import { fyeLabel } from "@/lib/labels/fye-label";
import { moneyTextOrNotSet } from "./money-text-or-not-set";

export interface CapitalSummaryCardProps {
  view: CompanyView;
  /** The Profile tab with the registers shown (or hidden again). */
  moreHref: string;
  showMore: boolean;
}

// "Compliance and capital" (mockup): year end, paid-up and issued capital, and whether any charge is registered.
export function CapitalSummaryCard({ view, moreHref, showMore }: CapitalSummaryCardProps) {
  const c = view.company;
  const charges = view.charges.filter((charge) => !charge.isFullyDischarged).length;
  return (
    <Card
      title="Compliance and capital"
      actions={
        <TaskMoreMenu>
          <ButtonLink href={moreHref}>{showMore ? "Hide registers" : "Show registrations and registers"}</ButtonLink>
        </TaskMoreMenu>
      }
    >
      <KeyValue
        pairs={[
          ["Financial year end", fyeLabel(c.financialYearEndDay, c.financialYearEndMonth) ?? "Not set"],
          ["Paid-up capital", moneyTextOrNotSet(c.paidUpCapitalCents, c.paidUpCapitalCurrency)],
          ["Issued capital", moneyTextOrNotSet(c.issuedCapitalCents, c.issuedCapitalCurrency)],
          ["Charges", charges === 0 ? "None registered" : charges + " registered"],
        ]}
      />
    </Card>
  );
}
