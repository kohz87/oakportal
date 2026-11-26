import Link from "next/link";
import { Card, EmptyState, ListRow, Pill } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format";
import { responseStatusTone } from "../../../_lib/response-status-tone";
import type { SubmissionRow } from "@/server/forms/list-submissions";

// The responses tab of the builder: the latest responses, and a note where the drop-off funnel will go.
export function BuilderResponsesPanel({ formId, rows }: { formId: string; rows: SubmissionRow[] }) {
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
      <Card title="Where people stop" subtitle="Drop-off by question" className="side-col">
        <EmptyState title="Not built yet" description="The question-by-question drop-off view is not part of this release." />
      </Card>
    </div>
  );
}
