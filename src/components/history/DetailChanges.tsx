import { Card } from "@/components/ui/Card";
import type { DetailChange } from "@/lib/diff/detail-change";

export interface DetailChangesProps {
  changes: readonly DetailChange[];
}

// The settings, rules and questions that differ, each with what it was and what it became. Nothing when none do.
export function DetailChanges({ changes }: DetailChangesProps) {
  if (changes.length === 0) return null;
  return (
    <Card title="Settings and questions">
      <dl className="hist-changes">
        {changes.map((change, index) => (
          <div key={index}>
            <dt>{change.label}</dt>
            <dd>
              {change.before === null ? null : <del>{change.before}</del>}
              {change.after === null ? null : <ins>{change.after}</ins>}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
