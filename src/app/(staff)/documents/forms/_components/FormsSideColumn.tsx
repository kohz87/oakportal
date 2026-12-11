import { Card, ListRow, Pill } from "@/components/ui";
import { formatRelativeDate } from "@/lib/time/format";
import type { RecentSubmission } from "@/server/forms/list-recent-submissions";

export interface FormsSideColumnProps {
  warnings: { id: string; title: string }[];
  recent: RecentSubmission[];
}

// The side column of the forms list: forms needing a fix, and the most recently completed responses.
export function FormsSideColumn({ warnings, recent }: FormsSideColumnProps) {
  return (
    <aside className="side-col">
      <Card title="Forms with warnings" subtitle="Across all forms">
        <div className="list">
          {warnings.length === 0 ? <p className="mut">None yet</p> : null}
          {warnings.map((form) => (
            <ListRow
              key={form.id}
              title={form.title}
              subtitle="Published with no questions"
              href={"/documents/forms/" + form.id + "/builder"}
              right={<Pill tone="amber">Fix</Pill>}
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
              subtitle={(row.respondentName ?? "Someone") + " · " + formatRelativeDate(row.submittedAt)}
              href={"/documents/forms/" + row.formId + "/responses/" + row.id}
            />
          ))}
        </div>
      </Card>
    </aside>
  );
}
