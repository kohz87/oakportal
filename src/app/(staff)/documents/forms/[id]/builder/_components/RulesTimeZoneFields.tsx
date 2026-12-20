import { Field, SelectInput } from "@/components/ui";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import { timeZoneLabel } from "@/lib/forms/checks/time-zone-label";
import { TIMEZONE_VALUES } from "@/lib/forms/validation/timezone-values";

export interface RulesTimeZoneFieldsProps {
  rules: FieldValidation;
}

// The zone a time question starts with. The reader keeps only a zone from the list (anything else reads as Singapore), so the
// select offers exactly that list.
export function RulesTimeZoneFields({ rules }: RulesTimeZoneFieldsProps) {
  return (
    <div className="stack">
      <Field label="Default time zone">
        <SelectInput name="rule:timezoneDefault" defaultValue={rules.timezoneDefault} options={TIMEZONE_VALUES.map((zone) => ({ value: zone, label: timeZoneLabel(zone) }))} />
      </Field>
    </div>
  );
}
