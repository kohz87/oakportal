import { Card, ListRow, Pill } from "@/components/ui";
import type { DropoffRow } from "@/server/forms/compute-dropoff";
import { FormDropoffCard } from "./FormDropoffCard";
import { formatRelativeDateTime } from "@/lib/time/format";
import { responseStatusTone } from "../../../_lib/response-status-tone";
import type { SubmissionRow } from "@/server/forms/list-submissions";

export interface BuilderResponsesPanelProps {
  formId: string;
  rows: SubmissionRow[];
  dropoff: { views: number; submitted: number; drafts: number; rows: DropoffRow[] };
}

// The responses tab of the builder: where people stop (main) and the latest responses (side).
export function BuilderResponsesPanel({ formId, rows, dropoff }: BuilderResponsesPanelProps) {
  return (
    <div className="row">
      <FormDropoffCard rows={dropoff.rows} views={dropoff.views} />
      <aside className="side-col">
        <Card title="Recent responses" subtitle="Link each person to a contact">
          <div className="list">
            {rows.length === 0 ? <p className="mut">None yet</p> : null}
            {rows.slice(0, 5).map((row) => (
              <ListRow
                key={row.id}
                href={"/documents/forms/" + formId + "/responses/" + row.id}
                title={row.respondentName ?? row.respondentEmail ?? "Unnamed respondent"}
                subtitle={formatRelativeDateTime(row.submittedAt)}
                right={<Pill tone={responseStatusTone(row.status)}>{row.status}</Pill>}
              />
            ))}
          </div>
        </Card>
      </aside>
    </div>
  );
}
