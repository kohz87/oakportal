import Link from "next/link";
import { Card, ListRow, Pill } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";
import type { FilingListRow } from "@/server/sharepoint/filing/list-sharepoint-filings";
import { filingStatusText } from "../_lib/filing-status-text";
import { FilingRowButtons } from "./FilingRowButtons";

export interface SharePointFilingCardProps {
  rows: FilingListRow[];
  /** The person may retry and close (e-signing update). */
  canEdit: boolean;
  /** How many more filings are open than the list shows. */
  more?: number;
}

// "SharePoint filing": signed copies and finalised generated documents still on their way to SharePoint or stuck, with Retry and Mark as done. Nothing shows when all are filed.
export function SharePointFilingCard({ rows, canEdit, more = 0 }: SharePointFilingCardProps) {
  if (rows.length === 0) return null;
  return (
    <Card title="SharePoint filing" subtitle="Signed copies and finalised documents not yet in SharePoint">
      <div className="list">
        {rows.map((row) => {
          const status = filingStatusText(row.status);
          const waiting = row.status === "PENDING" || row.status === "PROCESSING";
          const detail = [row.companyName ?? "No company", row.destination, row.nextTryAt ? "next try " + formatDateTime(row.nextTryAt) : null, row.error].filter(Boolean).join(" · ");
          return (
            <ListRow
              key={row.id}
              title={row.generatedDocumentId ? <Link href={"/documents/generated/" + row.generatedDocumentId}>{row.documentTitle}</Link> : row.documentTitle}
              subtitle={detail}
              right={
                <>
                  <Pill tone={status.tone}>{status.text}</Pill>
                  {canEdit && !waiting ? <FilingRowButtons filingId={row.id} canClose={row.status === "REVIEW_REQUIRED" || row.status === "FAILED_PERMANENT"} /> : null}
                </>
              }
            />
          );
        })}
      </div>
      {more > 0 ? <p className="foot-note">{`…and ${more} more not shown here.`}</p> : null}
    </Card>
  );
}
