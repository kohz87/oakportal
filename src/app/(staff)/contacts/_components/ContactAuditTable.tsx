import { DataTable, Pill, type DataColumn } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { auditActionTone } from "@/lib/labels/audit-action-tone";
import { auditChannelLabel } from "@/lib/labels/audit-channel-label";

export interface AuditRowView {
  id: string;
  when: string;
  action: string;
  summary: string;
  actor: string;
  channel: string;
}

const columns: DataColumn<AuditRowView>[] = [
  { key: "when", label: "When" },
  {
    key: "action",
    label: "Action",
    render: (row) => (
      <Pill tone={auditActionTone(row.action)}>
        {humanizeEnum(row.action)}
      </Pill>
    ),
  },
  { key: "summary", label: "What happened", render: (row) => <b>{row.summary}</b> },
  { key: "actor", label: "Who" },
  { key: "channel", label: "Through", render: (row) => auditChannelLabel(row.channel) },
];

export function ContactAuditTable({ rows }: { rows: readonly AuditRowView[] }) {
  return (
    <DataTable
      columns={columns}
      rows={rows}
      rowKey={(row) => row.id}
      emptyText="No history yet"
      emptyHint="Changes to this contact appear here."
    />
  );
}
