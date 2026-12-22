import { useRef, useState } from "react";
import { Button } from "@/components/ui";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import type { ConditionModel } from "@/server/forms/rules/condition-model";
import { describeFieldRule } from "@/server/forms/rules/describe-field-rule";
import { readConditionGroups } from "@/server/forms/rules/read-condition-groups";
import { writeConditionGroups } from "@/server/forms/rules/write-condition-groups";
import type { EditableField, RuleSourceField } from "../_lib/editable-field";
import { reduceConditionModel, type ConditionAction } from "../_lib/reduce-condition-model";
import { ConditionGroupCard } from "./ConditionGroupCard";
import { ConditionRuleRow } from "./ConditionRuleRow";
import { UneditableRuleNotice } from "./UneditableRuleNotice";

export interface FieldConditionsEditorProps {
  field: EditableField;
  /** The questions above this one, the only ones a condition can read. */
  earlierFields: RuleSourceField[];
  formId: string;
  /** What the rule shows or hides, in the words: "question" (default) or "section". */
  subject?: string;
}

// The Conditions tab: the show or hide rule of a question as groups of conditions. The model is only sent back (conditionJson)
// after the person changes it, so an untouched stored rule is never written again. A rule the editor cannot hold is shown
// in words with Remove only.
export function FieldConditionsEditor({ field, earlierFields, formId, subject = "question" }: FieldConditionsEditorProps) {
  const [model, setModel] = useState<ConditionModel>(() => readConditionGroups(field.conditionRaw) ?? { groups: [] });
  const [edited, setEdited] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  if (field.ruleUneditable) {
    return <UneditableRuleNotice formId={formId} field={field} earlierFields={earlierFields} subject={subject} />;
  }

  const apply = (action: ConditionAction) => {
    setModel((current) => reduceConditionModel(current, action));
    setEdited(true);
    // Remove and All/Any are plain buttons, which send no input event, so the drawer is told here.
    if (root.current) markDialogDirty(root.current);
  };

  const firstKey = earlierFields[0]?.key ?? "";
  const canAdd = earlierFields.length > 0;
  const addReason = canAdd ? undefined : "Add a question above this one first";
  const conditionJson = JSON.stringify(writeConditionGroups(model));
  const questions = earlierFields.map((other) => ({ key: other.key, label: other.label, options: other.choices }));
  const summary = describeFieldRule(writeConditionGroups(model), questions) ?? "Shown when the conditions below are met.";

  return (
    <div className="stack" ref={root}>
      {model.groups.length > 0 ? <p>{summary}</p> : null}
      {model.groups.length === 0 ? (
        <div className="stack">
          <p className="foot-note">{"Always shown. Add a condition to show this " + subject + " only sometimes."}</p>
          <div>
            <Button icon="plus" reason={addReason} onClick={() => apply({ kind: "addGroup", firstKey })}>
              Add condition
            </Button>
          </div>
        </div>
      ) : (
        <>
          {model.groups.map((group, i) => (
            <ConditionGroupCard
              key={i}
              groupNumber={i + 1}
              logic={group.logic}
              ruleCount={group.rules.length}
              onLogic={(logic) => apply({ kind: "setLogic", i, logic })}
              onRemove={() => apply({ kind: "removeGroup", i })}
            >
              {group.rules.map((rule, j) => (
                <ConditionRuleRow
                  key={j}
                  groupNumber={i + 1}
                  ruleNumber={j + 1}
                  rule={rule}
                  earlierFields={earlierFields}
                  onChange={(partial) => apply({ kind: "setRule", i, j, partial })}
                  onRemove={() => apply({ kind: "removeRule", i, j })}
                />
              ))}
              <div>
                <Button size="sm" icon="plus" reason={addReason} onClick={() => apply({ kind: "addRule", i, firstKey })}>
                  Add condition
                </Button>
              </div>
            </ConditionGroupCard>
          ))}
          {model.groups.length > 1 ? <p className="foot-note">Shown when any group matches.</p> : null}
          <div className="row-center">
            <Button icon="plus" reason={addReason} onClick={() => apply({ kind: "addGroup", firstKey })}>
              Add condition group
            </Button>
            <Button size="sm" variant="ghost" onClick={() => apply({ kind: "clear" })}>
              Clear all conditions
            </Button>
          </div>
        </>
      )}
      {edited ? <input type="hidden" name="conditionJson" value={conditionJson} /> : null}
    </div>
  );
}
