import { Card } from "@/components/ui";
import type { ScoreTriggerView } from "@/server/score/score-trigger-view";
import { ScoreTriggerRow } from "./ScoreTriggerRow";

export interface ScoreTriggersCardProps {
  triggers: readonly ScoreTriggerView[];
}

// Setup › MCP: one row per Score trigger kind. Each sends its own signed calls to Score.
export function ScoreTriggersCard({ triggers }: ScoreTriggersCardProps) {
  return (
    <Card title="Score triggers">
      <div className="stack">
        {triggers.map((trigger) => (
          <ScoreTriggerRow key={trigger.kind} trigger={trigger} />
        ))}
      </div>
    </Card>
  );
}
