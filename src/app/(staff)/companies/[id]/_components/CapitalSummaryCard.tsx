import { ButtonLink, Card, KeyValue, type KeyValuePair } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { fyeLabel } from "@/lib/labels/fye-label";
import { moneyTextOrNotSet } from "./money-text-or-not-set";
import { sharesText } from "./shares-text";

export interface CapitalSummaryCardProps {
  view: CompanyView;
  /** The Profile tab with the registers shown (or hidden again). */
  moreHref: string;
  showMore: boolean;
}

// "Compliance and capital" (mockup): year end, paid-up capital, the issued shares (the same line, with the same name, as the Edit company form),
// the issued capital when one is recorded, and whether any charge is registered.
export function CapitalSummaryCard({ view, moreHref, showMore }: CapitalSummaryCardProps) {
  const c = view.company;
  const paidUpLine = view.shareCapital.find((line) => line.isPaidUp && !line.isTreasury);
  const charges = view.charges.filter((charge) => !charge.isFullyDischarged).length;
  const pairs: KeyValuePair[] = [
    ["Financial year end", fyeLabel(c.financialYearEndDay, c.financialYearEndMonth) ?? "Not set"],
    ["Paid-up capital", moneyTextOrNotSet(c.paidUpCapitalCents, c.paidUpCapitalCurrency)],
    ["Issued shares", paidUpLine ? sharesText(paidUpLine.numberOfShares) : "Not set"],
    ...(c.issuedCapitalCents ? [["Issued capital", moneyTextOrNotSet(c.issuedCapitalCents, c.issuedCapitalCurrency)] as KeyValuePair] : []),
    ["Charges", charges === 0 ? "None registered" : charges + " registered"],
  ];
  return (
    <Card
      title="Compliance and capital"
      actions={<ButtonLink href={moreHref} size="sm">{showMore ? "Hide registers" : "Show registrations and registers"}</ButtonLink>}
    >
      <KeyValue pairs={pairs} />
    </Card>
  );
}
