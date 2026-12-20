import { Field, SelectInput, TogglePill } from "@/components/ui";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import { PHONE_COUNTRY_CODE_VALUES } from "@/lib/forms/validation/phone-country-codes";

export interface RulesPhoneFieldsProps {
  rules: FieldValidation;
}

// The phone defaults: whether the country code is a separate select, and which code it starts with. The switch posts its own
// marker so an unchecked switch reads as off.
export function RulesPhoneFields({ rules }: RulesPhoneFieldsProps) {
  return (
    <div className="stack">
      <TogglePill
        name="rule:splitPhoneCountryCode"
        value="on"
        label="Ask for the country code separately"
        defaultChecked={rules.splitPhoneCountryCode}
      />
      <input type="hidden" name="rule-set:splitPhoneCountryCode" value="1" />
      <Field label="Default country code">
        <SelectInput name="rule:phoneDefaultCountryCode" defaultValue={rules.phoneDefaultCountryCode} options={PHONE_COUNTRY_CODE_VALUES.map((code) => ({ value: code, label: code }))} />
      </Field>
    </div>
  );
}
