import type { FieldType } from "./field-spec";

// The words for each type of question, on the Field types card and in a template's history.
export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  text: "Text",
  textarea: "Long text",
  date: "Date",
  time: "Time",
  number: "Number",
  currency: "Amount in S$",
  boolean: "Yes or no",
  choice: "Choice",
  person: "Person",
  fee: "Fee",
};
