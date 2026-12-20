import { TogglePill } from "@/components/ui";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import { RulesDateBound } from "./RulesDateBound";

export interface RulesDateFieldsProps {
  rules: FieldValidation;
  dateFields: { key: string; label: string }[];
}

// The two bounds of a date question and its defaults to today. Each switch posts its own marker so an unchecked switch reads as off.
export function RulesDateFields({ rules, dateFields }: RulesDateFieldsProps) {
  return (
    <div className="stack">
      <RulesDateBound side="min" rules={rules} dateFields={dateFields} />
      <RulesDateBound side="max" rules={rules} dateFields={dateFields} />
      <TogglePill name="rule:defaultToday" value="on" label="Start on today's date" defaultChecked={rules.defaultToday} />
      <input type="hidden" name="rule-set:defaultToday" value="1" />
      <TogglePill
        name="rule:alwaysDefaultToday"
        value="on"
        label="Always today"
        description="The person cannot change it on the form."
        defaultChecked={rules.alwaysDefaultToday}
      />
      <input type="hidden" name="rule-set:alwaysDefaultToday" value="1" />
    </div>
  );
}
