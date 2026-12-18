import Link from "next/link";
import { Card, EmptyState, KeyValue } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { moneyTextOrNotSet } from "./money-text-or-not-set";
import { shareCapitalSummary } from "./share-capital-summary";

export interface SummaryShareCapitalCardProps {
  companyId: string;
  view: CompanyView;
  className?: string;
}

const SHOWN_CLASSES = 3;

// "Share capital" (overview): the paid-up capital, the issued shares and the share classes. The register itself is kept on the Profile tab.
export function SummaryShareCapitalCard({ companyId, view, className }: SummaryShareCapitalCardProps) {
  const c = view.company;
  const summary = shareCapitalSummary(view.shareCapital);
  const shown = summary.classes.slice(0, SHOWN_CLASSES);
  const more = summary.classes.length - shown.length;
  const nothingRecorded = view.shareCapital.length === 0 && (c.paidUpCapitalCents === null || c.paidUpCapitalCents === undefined);
  return (
    <Card
      title="Share capital"
      subtitle="Issued and paid-up"
      className={className}
      actions={<Link href={"/companies/" + companyId + "?tab=profile&more=1#registers"}>Capital details</Link>}
    >
      {nothingRecorded ? (
        <EmptyState title="No share capital recorded" />
      ) : (
        <KeyValue
          pairs={[
            ["Paid-up capital", moneyTextOrNotSet(c.paidUpCapitalCents, c.paidUpCapitalCurrency)],
            ["Issued shares", summary.issuedShares ?? "Not set"],
            [
              "Share classes",
              shown.length === 0 ? (
                "Not set"
              ) : (
                <>
                  {shown.map((line) => (
                    <div key={line.key}>{line.text}</div>
                  ))}
                  {more > 0 ? <div>+ {more} more</div> : null}
                </>
              ),
            ],
          ]}
        />
      )}
    </Card>
  );
}
