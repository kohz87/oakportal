import { Card, KeyValue } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { fyeLabel } from "@/lib/labels/fye-label";
import { moneyText } from "./money-text";

export interface CapitalSummaryCardProps {
  view: CompanyView;
}

// "Compliance and capital" (mockup): year end, paid-up and issued capital, and whether any charge is registered.
export function CapitalSummaryCard({ view }: CapitalSummaryCardProps) {
  const c = view.company;
  const charges = view.charges.filter((charge) => !charge.isFullyDischarged).length;
  return (
    <Card title="Compliance and capital">
      <KeyValue
        pairs={[
          ["Financial year end", fyeLabel(c.financialYearEndDay, c.financialYearEndMonth) ?? "Not set"],
          ["Paid-up capital", moneyText(c.paidUpCapitalCents, c.paidUpCapitalCurrency)],
          ["Issued capital", moneyText(c.issuedCapitalCents, c.issuedCapitalCurrency)],
          ["Charges", charges === 0 ? "None registered" : charges + " registered"],
        ]}
      />
    </Card>
  );
}
