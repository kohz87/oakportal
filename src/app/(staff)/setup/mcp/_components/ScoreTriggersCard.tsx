import { Card } from "@/components/ui";
import type { ScoreTriggerView } from "@/server/score/score-trigger-view";
import { ScoreTriggerRow } from "./ScoreTriggerRow";

export interface ScoreTriggersCardProps {
  triggers: readonly ScoreTriggerView[];
}

// Setup › MCP: one row per Score trigger kind, then the note about signed calls. Each sends its own signed calls to Score.
export function ScoreTriggersCard({ triggers }: ScoreTriggersCardProps) {
  return (
    <Card title="Score triggers" subtitle="Oakportal events that start a job in your Score team room">
      <div className="list">
        {triggers.map((trigger) => (
          <ScoreTriggerRow key={trigger.kind} trigger={trigger} />
        ))}
      </div>
      <span className="foot-note">
        Calls are signed with the trigger secret from Score. Score queues calls while busy and caps each job at US$5 unless raised there.
      </span>
    </Card>
  );
}
