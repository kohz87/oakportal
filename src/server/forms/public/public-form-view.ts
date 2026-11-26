// What the public form shows for one question. type is the FormFieldType name.
export interface FieldOption {
  value: string;
  label: string;
}

export interface PublicFormField {
  id: string;
  key: string;
  type: string;
  label: string | null;
  helpText: string | null;
  placeholder: string | null;
  isRequired: boolean;
  hideLabel: boolean;
  isReadOnly: boolean;
  // True for an ID-number question (decided by the same rule as submissions): its value is never sent back to a page.
  isIdNumber: boolean;
  options: FieldOption[];
}
