import { ButtonLink, Card, ListRow, Pill } from "@/components/ui";

export interface AccountingSystemCardProps {
  exportHref: string;
}

// Where invoices can go. Only the CSV export works today; the connectors are planned.
export function AccountingSystemCard({ exportHref }: AccountingSystemCardProps) {
  return (
    <Card title="Accounting system" subtitle="Invoices leave through a connector">
      <div className="list">
        <ListRow title="Xero" subtitle="Planned connector" right={<Pill tone="grey">Planned</Pill>} />
        <ListRow title="QuickBooks" subtitle="Planned connector" right={<Pill tone="grey">Planned</Pill>} />
        <ListRow
          title="CSV export"
          subtitle="Available today: the current view"
          right={<ButtonLink href={exportHref} prefetch={false} size="sm" variant="default">Download</ButtonLink>}
        />
      </div>
    </Card>
  );
}
