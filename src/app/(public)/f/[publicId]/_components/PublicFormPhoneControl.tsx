import { SelectInput, TextInput } from "@/components/ui";
import { splitPhone } from "@/lib/forms/checks/split-phone";
import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";
import { PHONE_COUNTRY_CODE_VALUES } from "@/lib/forms/validation/phone-country-codes";
import { answerInputName } from "@/server/forms/public/answer-input-name";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import type { PublicFieldAria } from "./public-field-aria";

export interface PublicFormPhoneControlProps {
  field: PublicFormField;
  value: string;
  id: string;
  aria: PublicFieldAria;
}

// A phone answer: a country code (a select, defaulted from the question) and the number. Both post by name, so it works with
// script off; the server joins them into "+65 91234567".
export function PublicFormPhoneControl({ field, value, id, aria }: PublicFormPhoneControlProps) {
  const name = answerInputName(field.key);
  const rules = readFieldValidation(field.validation);
  const split = splitPhone(value, rules.phoneDefaultCountryCode);
  const listed = PHONE_COUNTRY_CODE_VALUES.includes(split.code);
  const codes = listed ? PHONE_COUNTRY_CODE_VALUES : [split.code, ...PHONE_COUNTRY_CODE_VALUES];
  return (
    <div className="pub-split" id={id + "-phone"}>
      <SelectInput
        name={name + ":code"}
        defaultValue={split.code}
        aria-label="Country code"
        autoComplete="tel-country-code"
        options={codes.map((code) => ({ value: code, label: code }))}
      />
      <TextInput
        id={id}
        type="tel"
        name={name}
        inputMode="tel"
        autoComplete="tel-national"
        defaultValue={split.number}
        required={field.isRequired}
        aria-label={field.hideLabel ? field.label ?? "Phone number" : undefined}
        {...aria}
      />
    </div>
  );
}
