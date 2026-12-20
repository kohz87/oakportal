import type { EditableField, RuleSourceField } from "../_lib/editable-field";
import { RepeatSectionForm } from "./RepeatSectionForm";
import { RepeatSectionRuleForm } from "./RepeatSectionRuleForm";

// What the drawer shows for a repeating section marker: the settings form and the show or hide rule on the start, a short note on the end.
// The questions between the two markers repeat for each entry the person adds.
export function RepeatMarkerDrawerBody({ formId, field, earlierFields }: { formId: string; field: EditableField; earlierFields: RuleSourceField[] }) {
  if (field.repeat) {
    return (
      <div className="stack">
        <RepeatSectionForm key={"settings:" + JSON.stringify([field.id, field.repeat, field.label])} formId={formId} fieldId={field.id} title={field.label ?? ""} settings={field.repeat.settings} members={field.repeat.members} storedTotalKey={field.repeat.settings.total?.fieldKey ?? null} />
        <RepeatSectionRuleForm key={"rule:" + JSON.stringify([field.id, field.condition, field.conditionRaw, field.ruleUneditable, field.conditionUnsupported])} formId={formId} field={field} earlierFields={earlierFields} />
      </div>
    );
  }
  return <p className="foot-note">This is where the repeating section ends. The questions above it, back to its start, are asked again for each entry.</p>;
}
