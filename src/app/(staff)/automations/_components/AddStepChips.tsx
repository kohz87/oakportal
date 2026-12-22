import { Chip } from "@/components/ui";
import { ACTION_LABEL, ACTION_TRIGGERS } from "@/server/automations/automation-labels";
import { AUTOMATION_ACTION_TYPES, type AutomationActionName, type AutomationTriggerName } from "@/server/automations/automation-kinds";

export interface AddStepChipsProps {
  trigger: AutomationTriggerName;
  // AI review can be added once. Steps already on the automation are not offered again.
  present: AutomationActionName[];
  onAdd: (actionType: AutomationActionName) => void;
}

// The "Then" chips. An action that does not suit the trigger cannot be added, and says so.
export function AddStepChips({ trigger, present, onAdd }: AddStepChipsProps) {
  return (
    <div className="chips" role="group" aria-label="Add a step">
      {AUTOMATION_ACTION_TYPES.map((actionType) => {
        const fitsTrigger = ACTION_TRIGGERS[actionType].includes(trigger);
        const onlyOnce = actionType === "AI_REVIEW" && present.includes("AI_REVIEW");
        const reason = !fitsTrigger ? "Does not work with this trigger" : onlyOnce ? "Already added" : null;
        return (
          <Chip key={actionType} disabled={reason !== null} title={reason ?? undefined} onClick={() => onAdd(actionType)}>
            + {ACTION_LABEL[actionType]}
          </Chip>
        );
      })}
    </div>
  );
}
