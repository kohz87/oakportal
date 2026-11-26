import { EmptyState } from "@/components/ui";
import type { DraftRow } from "../_lib/to-draft-rows";
import { DraftStageRow } from "./DraftStageRow";

export interface DraftStageListProps {
  versionId: string;
  rows: DraftRow[];
}

// The stages of the draft in order, each with its own controls.
export function DraftStageList({ versionId, rows }: DraftStageListProps) {
  if (rows.length === 0) {
    return <EmptyState title="No stages yet" description="Add the first stage, then publish the version." />;
  }
  const orderedIds = rows.map((row) => row.id);
  return (
    <div className="list">
      {rows.map((row, index) => (
        <DraftStageRow key={row.id} row={row} versionId={versionId} orderedIds={orderedIds} index={index} />
      ))}
    </div>
  );
}
