import Link from "next/link";
import { Card, EmptyState, ListRow, Pill } from "@/components/ui";
import type { DropoffRow } from "@/server/forms/compute-dropoff";
import { FormDropoffCard } from "./FormDropoffCard";
import { formatDateTime } from "@/lib/time/format";
import { responseStatusTone } from "../../../_lib/response-status-tone";
import type { SubmissionRow } from "@/server/forms/list-submissions";

export interface BuilderResponsesPanelProps {
  formId: string;
  rows: SubmissionRow[];
  dropoff: { submitted: number; drafts: number; rows: DropoffRow[] };
}

// The responses tab of the builder: the latest responses and where people stop.
export function BuilderResponsesPanel({ formId, rows, dropoff }: BuilderResponsesPanelProps) {
  return (
    <div className="row">
      <Card title="Recent responses" subtitle="Link each person to a contact" className="grow">
        {rows.length === 0 ? (
          <EmptyState title="No responses yet" description="Responses appear here once people submit the form." />
        ) : (
          <div className="list">
            {rows.slice(0, 5).map((row) => (
              <ListRow
                key={row.id}
                href={"/documents/forms/" + formId + "/responses/" + row.id}
                title={row.respondentName ?? "Unnamed respondent"}
                subtitle={formatDateTime(row.submittedAt)}
                right={<Pill tone={responseStatusTone(row.status)}>{row.status}</Pill>}
              />
            ))}
          </div>
        )}
        <p className="foot-note">
          <Link href={"/documents/forms/" + formId + "?tab=responses"}>All responses</Link>
        </p>
      </Card>
      <FormDropoffCard submitted={dropoff.submitted} drafts={dropoff.drafts} rows={dropoff.rows} />
    </div>
  );
}
