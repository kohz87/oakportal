import { readFieldValidation } from "@/lib/forms/validation/read-field-validation";

// A section-fed dropdown linked to an ID number question must never take that number as its answer (it would be stored in clear and shown
// to staff): its link to the ID question is dropped, so each person is offered by place ("new-person:<n>") and staff see the name from
// that place. A link to any other question (a hidden record ID) is kept. Returns the validation to build the choices from.
export function dropIdNumberLink(validation: unknown, fields: readonly { key: string; isIdNumber?: boolean }[]): unknown {
  const rules = readFieldValidation(validation);
  const idKey = rules.optionsFromRepeatFieldIdKey;
  if (!idKey || !fields.some((field) => field.key === idKey && field.isIdNumber === true)) return validation;
  return { ...rules, optionsFromRepeatFieldIdKey: null };
}
