export type ParameterType = "STRING" | "INTEGER" | "DECIMAL" | "BOOLEAN" | "DATE" | "ENUM";

export type ParameterDraft = {
  key: string;
  label: string;
  type: ParameterType;
  required: boolean;
  description: string;
  options: string;
};

export const PARAMETER_TYPE_OPTIONS: readonly { value: ParameterType; label: string }[] = [
  { value: "STRING", label: "Text" },
  { value: "INTEGER", label: "Whole number" },
  { value: "DECIMAL", label: "Decimal" },
  { value: "BOOLEAN", label: "Yes or no" },
  { value: "DATE", label: "Date" },
  { value: "ENUM", label: "Choice from a list" },
];
