import { EmptyState, ListRow } from "@/components/ui";
import type { PreviewData } from "../_lib/preview-cycle";

// The dates the preview produced, one block per cycle.
export function PreviewResults({ occurrences }: { occurrences: PreviewData["occurrences"] }) {
  if (occurrences.length === 0) return <EmptyState title="No dates fall in this period." />;
  return (
    <div className="stack">
      {occurrences.map((cycle) => (
        <div key={cycle.key} className="stack">
          <h3>{cycle.label}</h3>
          <div className="list">
            {cycle.milestones.map((milestone) => (
              <ListRow key={milestone.key} title={milestone.label} subtitle={milestone.date} />
            ))}
            <ListRow title="Due date" subtitle={cycle.dueDate} />
          </div>
        </div>
      ))}
    </div>
  );
}
