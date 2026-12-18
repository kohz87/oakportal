import Link from "next/link";
import { Card, DataTable, Pill, type DataColumn } from "@/components/ui";
import { formatDate } from "@/lib/time/format-date";
import type { OverviewData } from "./load-overview-data";
import { overviewDocumentRows, type OverviewDocumentRow } from "./overview-document-rows";

export interface SummaryDocumentsCardProps {
  companyId: string;
  data: OverviewData;
  className?: string;
}

const SHOWN = 6;

const COLUMNS: DataColumn<OverviewDocumentRow>[] = [
  { key: "title", label: "Document", width: "grow", sub: (row) => row.sub },
  { key: "kind", label: "Kind", width: "nowrap" },
  { key: "date", label: "Date", width: "nowrap", render: (row) => formatDate(row.date) },
  { key: "status", label: "Status", width: "nowrap", render: (row) => <Pill tone={row.status.tone}>{row.status.label}</Pill> },
];

// "Documents": the latest generated documents and vault files as one table, newest first, each row opening the document.
export function SummaryDocumentsCard({ companyId, data, className }: SummaryDocumentsCardProps) {
  return (
    <Card
      title="Documents"
      subtitle="Vault and generated"
      className={className}
      actions={<Link href={"/companies/" + companyId + "?tab=documents"}>All documents</Link>}
    >
      <DataTable columns={COLUMNS} rows={overviewDocumentRows(data, SHOWN)} rowKey={(row) => row.id} rowHref={(row) => row.href} emptyText="No documents yet" />
    </Card>
  );
}
