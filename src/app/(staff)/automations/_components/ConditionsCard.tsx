import { Button, Card } from "@/components/ui";
import type { AutomationConditions } from "@/server/automations/automation-conditions-schema";
import type { ConditionEdit } from "../_lib/edit-conditions";
import { groupSentence } from "../_lib/group-sentence";
import { AutomationConditionRow, type ConditionSubject } from "./AutomationConditionRow";

export interface ConditionsCardProps {
  conditions: AutomationConditions;
  questions: readonly ConditionSubject[];
  // What "every ..." the automation runs for when there is no condition.
  everyWhat?: string;
  idQuestions?: { key: string; label: string }[];
  // Why no condition can be added when there are no questions to choose.
  noQuestionsReason?: string;
  firstKey: string;
  readOnly: boolean;
  onEdit: (edit: ConditionEdit) => void;
}

// The "Only if" card: groups of conditions, the same shape as the form builder's show and hide rules. Groups are joined with or, the rules in a
// group with and or or. With no conditions the automation always runs.
export function ConditionsCard({ conditions, questions, everyWhat = "response", idQuestions = [], noQuestionsReason = "Add a question to the form first", firstKey, readOnly, onEdit }: ConditionsCardProps) {
  const groups = "groups" in conditions ? conditions.groups : [];
  const canAdd = questions.length > 0;
  const addReason = canAdd ? undefined : noQuestionsReason;
  return (
    <Card title="Only if" subtitle={"Leave this empty to run for every " + everyWhat + "."}>
      <div className="stack">
        {groups.length === 0 ? <p className="foot-note">Always runs. Add a condition to run it only sometimes.</p> : null}
        {groups.map((group, groupIndex) => (
          <div key={groupIndex} className="stack">
            <p className="foot-note">{groupSentence(group, [...questions, ...idQuestions])}</p>
            {group.rules.map((rule, ruleIndex) => (
              <AutomationConditionRow
                key={ruleIndex}
                groupNumber={groupIndex + 1}
                ruleNumber={ruleIndex + 1}
                rule={rule}
                questions={questions}
                idQuestions={idQuestions}
                readOnly={readOnly}
                onChange={(patch) => onEdit({ kind: "setRule", group: groupIndex, rule: ruleIndex, patch })}
                onRemove={() => onEdit({ kind: "removeRule", group: groupIndex, rule: ruleIndex })}
              />
            ))}
            {readOnly ? null : (
              <div className="row-center">
                <Button size="sm" icon="plus" reason={addReason} onClick={() => onEdit({ kind: "addRule", group: groupIndex, firstKey })}>
                  Add condition
                </Button>
                <Button size="sm" variant="ghost" onClick={() => onEdit({ kind: "removeGroup", group: groupIndex })}>
                  Remove group
                </Button>
                {group.rules.length > 1 ? (
                  <Button size="sm" variant="ghost" onClick={() => onEdit({ kind: "setLogic", group: groupIndex, logic: group.logic === "and" ? "or" : "and" })}>
                    {group.logic === "and" ? "Match any condition in this group" : "Match all conditions in this group"}
                  </Button>
                ) : null}
              </div>
            )}
          </div>
        ))}
        {groups.length > 1 ? <p className="foot-note">Runs when any group matches.</p> : null}
        {readOnly ? null : (
          <div className="row-center">
            <Button icon="plus" reason={addReason} onClick={() => onEdit({ kind: "addGroup", firstKey })}>
              Add condition group
            </Button>
            {groups.length > 0 ? (
              <Button variant="ghost" onClick={() => onEdit({ kind: "clear" })}>
                Clear all conditions
              </Button>
            ) : null}
          </div>
        )}
      </div>
    </Card>
  );
}
