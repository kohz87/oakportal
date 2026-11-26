import { EmptyState, ListRow, Pill } from "@/components/ui";
import { describeExpression } from "../_lib/describe-expression";
import { MILESTONE_TYPE_OPTIONS } from "../_lib/milestone-options";

export interface CurrentMilestonesCardProps {
  milestones: { milestoneKey: string; name: string; type: string; isActive: boolean; dateExpression: unknown }[];
}

// The milestones of the published version. Read only: change them through a draft.
export function CurrentMilestonesCard({ milestones }: CurrentMilestonesCardProps) {
  if (milestones.length === 0) return <EmptyState title="No milestones yet." />;
  return (
    <div className="list">
      {milestones.map((milestone) => {
        const typeLabel = MILESTONE_TYPE_OPTIONS.find((option) => option.value === milestone.type)?.label ?? milestone.type;
        const subtitle = describeExpression(milestone.dateExpression) + (milestone.isActive ? "" : ", switched off");
        return (
          <ListRow
            key={milestone.milestoneKey}
            title={milestone.name}
            subtitle={subtitle}
            right={<Pill tone="blue">{typeLabel}</Pill>}
          />
        );
      })}
    </div>
  );
}
