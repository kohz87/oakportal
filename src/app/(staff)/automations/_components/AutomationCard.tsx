import { ButtonLink, Card, Pill, type PillTone } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import { formatDate } from "@/lib/time/format";
import { ACTION_LABEL } from "@/server/automations/automation-labels";
import type { AutomationActionName, AutomationTriggerName } from "@/server/automations/automation-kinds";
import { triggerSentence } from "../_lib/trigger-sentence";

export interface AutomationCardProps {
  id: string;
  name: string;
  trigger: AutomationTriggerName;
  formTitle: string | null;
  status: string;
  statusLabel: string;
  pausedReason: string | null;
  stepTypes: AutomationActionName[];
  lastRunAt: Date | null;
  needsAttention: number;
}

const STATUS_TONE: Record<string, PillTone> = { DRAFT: "grey", ENABLED: "green", PAUSED: "amber", ARCHIVED: "grey" };

// One automation on the list, like PipelineCard: its trigger sentence, the action chips in order, a status pill (with the reason when paused)
// and a red count of runs that need attention. The whole card opens the automation.
export function AutomationCard({ id, name, trigger, formTitle, status, statusLabel, pausedReason, stepTypes, lastRunAt, needsAttention }: AutomationCardProps) {
  const lastRun = lastRunAt ? "Last run " + formatDate(lastRunAt) : "Not run yet";
  return (
    <Card
      className="pipe-card"
      title={name}
      subtitle={triggerSentence(trigger, formTitle) + " · " + lastRun}
      actions={
        <span className="acts">
          <Pill tone={STATUS_TONE[status] ?? "grey"}>{statusLabel}</Pill>
          {needsAttention > 0 ? <Pill tone="red">{countNoun(needsAttention, "run") + (needsAttention === 1 ? " needs" : " need") + " attention"}</Pill> : null}
          <ButtonLink href={"/automations/" + id} size="sm">
            Open
          </ButtonLink>
        </span>
      }
    >
      {pausedReason ? <p className="foot-note">{pausedReason}</p> : null}
      <div className="row-center">
        {stepTypes.length === 0 ? <span className="foot-note">No steps yet</span> : null}
        {stepTypes.map((actionType, index) => (
          <span key={index} className="chip">
            {index + 1}. {ACTION_LABEL[actionType]}
          </span>
        ))}
      </div>
    </Card>
  );
}
