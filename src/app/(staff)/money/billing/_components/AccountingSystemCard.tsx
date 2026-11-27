import { Card, ListRow, Pill } from "@/components/ui";

// Where invoices can go. Only the CSV export works today; the connectors are planned.
export function AccountingSystemCard() {
  return (
    <Card title="Accounting system" subtitle="Invoices leave through a connector">
      <div className="list">
        <ListRow title="Xero" subtitle="Planned connector" right={<Pill tone="grey">Planned</Pill>} />
        <ListRow title="QuickBooks" subtitle="Planned connector" right={<Pill tone="grey">Planned</Pill>} />
        <ListRow
          title="CSV export"
          subtitle="Available today"
          right={<Pill tone="green">Available</Pill>}
        />
      </div>
    </Card>
  );
}
