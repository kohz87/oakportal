import { Card, ListRow, Pill } from "@/components/ui";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import type { EnvelopeFilingRow } from "@/server/sharepoint/filing/list-envelope-filings";
import { FilingRowButtons } from "../../_components/FilingRowButtons";
import { filingStatusText } from "../../_lib/filing-status-text";
import { filingFolderCounts } from "../_lib/filing-folder-counts";
import { filingFolderOfRow } from "../_lib/filing-folder-of-row";

// Where each signed copy went to SharePoint: one row per document with its folder, when it was filed, a link to it and
// the buttons a person with edit rights may use. A document with no filing row says so; rows that match no document are
// listed by their title.
export function FilingFilesCard({
  filings,
  documents,
  companyName,
  canUpdate,
}: {
  filings: EnvelopeFilingRow[];
  documents: { id: string; fileName: string }[];
  companyName: string | null;
  canUpdate: boolean;
}) {
  const subtitle = filingFolderCounts(filings, companyName).join(" · ");
  const documentIds = new Set(documents.map((document) => document.id));
  const orphans = filings.filter((row) => !row.documentId || !documentIds.has(row.documentId));
  const renderRow = (row: EnvelopeFilingRow, name: string) => {
    const status = row.closedByHand ? { text: "Marked as done by hand", tone: "grey" as const } : filingStatusText(row.status);
    const detail = [
      filingFolderOfRow(row, companyName),
      row.status === "COMPLETED" && row.filedAt ? "Filed " + formatDateTimeSgt(row.filedAt) : null,
      row.status !== "COMPLETED" ? row.lastError : null,
    ];
    return (
      <ListRow
        key={row.id}
        title={name}
        subtitle={detail.filter(Boolean).join(" · ")}
        right={
          <>
            <Pill tone={status.tone}>{status.text}</Pill>
            {row.webUrl?.startsWith("https://") ? (
              <a href={row.webUrl} target="_blank" rel="noreferrer">
                Open in SharePoint
              </a>
            ) : null}
            {canUpdate && row.canRetry ? <FilingRowButtons filingId={row.id} canClose={row.canClose} /> : null}
          </>
        }
      />
    );
  };
  return (
    <Card title="SharePoint filing" subtitle={subtitle}>
      <div className="list">
        {documents.map((document) => {
          const rows = filings.filter((row) => row.documentId === document.id);
          if (rows.length === 0) return <ListRow key={document.id} title={document.fileName} subtitle="Not filed in SharePoint" />;
          return rows.map((row) => renderRow(row, document.fileName));
        })}
        {orphans.map((row) => renderRow(row, row.title))}
      </div>
    </Card>
  );
}
