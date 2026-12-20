import { Card, ListRow, Pill } from "@/components/ui";
import { formatRelativeDate } from "@/lib/time/format";
import type { FormNeedingAttention } from "@/server/forms/list-forms-needing-attention";
import type { RecentSubmission } from "@/server/forms/list-recent-submissions";
import { responseStatusTone } from "../_lib/response-status-tone";
import { attentionReason } from "../_lib/attention-reason";

export interface FormsSideColumnProps {
  attention: FormNeedingAttention[];
  recent: RecentSubmission[];
}

// The side column of the forms list: forms needing attention (unresolved AI warnings, or published with no questions), and the 8 most recently
// completed responses with their status.
export function FormsSideColumn({ attention, recent }: FormsSideColumnProps) {
  return (
    <aside className="side-col">
      <Card title="Forms needing attention" subtitle="Across all forms">
        <div className="list">
          {attention.length === 0 ? <p className="mut">Nothing needs attention</p> : null}
          {attention.map((form) => (
            <ListRow
              key={form.id}
              title={form.title}
              subtitle={attentionReason(form)}
              href={form.flaggedResponses > 0 ? "/documents/forms/" + form.id + "?tab=responses&status=flagged" : "/documents/forms/" + form.id + "/builder"}
              right={<Pill tone="amber">{form.flaggedResponses > 0 ? "Review" : "Fix"}</Pill>}
            />
          ))}
        </div>
      </Card>
      <Card title="Most recently completed" subtitle="Across all forms">
        <div className="list">
          {recent.length === 0 ? <p className="mut">None yet</p> : null}
          {recent.map((row) => (
            <ListRow
              key={row.id}
              title={row.formTitle}
              subtitle={row.respondentLabel + " · " + formatRelativeDate(row.submittedAt)}
              href={"/documents/forms/" + row.formId + "/responses/" + row.id}
              right={<Pill tone={responseStatusTone(row.status)}>{row.status}</Pill>}
            />
          ))}
        </div>
      </Card>
    </aside>
  );
}
