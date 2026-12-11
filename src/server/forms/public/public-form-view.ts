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
  // The stored show or hide rule, in any of its shapes; a question with one never renders as browser-required.
  condition: unknown;
  /** Show the required star without the browser required attribute (a rule decides whether the question applies). */
  requiredMark?: boolean;
  options: FieldOption[];
  /** Tells a repeat-group marker from a page break. */
  inputType?: string | null;
  /** Set by the staff preview only: the question's rule in plain words. */
  ruleSummary?: string | null;
  /** Set by the staff preview only: the question has a rule Oakportal cannot check. */
  conditionUnsupported?: boolean;
}
