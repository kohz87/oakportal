import { Card, EmptyState } from "@/components/ui";
import type { DropoffRow } from "@/server/forms/compute-dropoff";

export interface FormDropoffCardProps {
  submitted: number;
  drafts: number;
  rows: DropoffRow[];
}

// Where people stop: for each question, how many saved drafts last stopped there. Built from the drafts still kept.
export function FormDropoffCard({ submitted, drafts, rows }: FormDropoffCardProps) {
  const most = Math.max(1, ...rows.map((row) => row.stopped));
  return (
    <Card title="Where people stop" subtitle={drafts + (drafts === 1 ? " saved draft" : " saved drafts") + " · " + submitted + " submitted"} className="side-col">
      {drafts === 0 ? (
        <EmptyState title="No saved drafts" description="When people save part of the form, the question they stopped at shows here." />
      ) : (
        <div className="list">
          {rows.map((row) => (
            <div key={row.fieldKey} className="li">
              <span className="a">
                <b>{row.label}</b>
                <span className="bar" role="img" aria-label={row.stopped + " stopped here"}>
                  <span style={{ width: (row.stopped / most) * 100 + "%" }} />
                </span>
              </span>
              <b>{row.stopped}</b>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
