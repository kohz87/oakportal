// The type of a value a document asks for. "choice" is a value picked from a list (FieldSpec.choices). "person" picks one of the
// company's people (choices are the groups that may be picked, none meaning any) and "fee" one of its services' fees (the one choice, if
// any, is the service). Both are answered company by company.
export const FIELD_TYPES = ["text", "textarea", "date", "time", "number", "currency", "boolean", "choice", "person", "fee"] as const;
export type FieldType = (typeof FIELD_TYPES)[number];
// The types whose stored options mean something.
export const OPTION_TYPES: readonly FieldType[] = ["choice", "person", "fee"];

export type FieldChoice = { value: string; label: string };

// What a field is, for its control and its printed value. "set" comes from the Oakportal field types card, "stored" from the
// template's own definition, "inferred" from the key or label (an inferred type never blocks a value).
export type FieldSpec = {
  key: string;
  label: string;
  type: FieldType;
  choices: FieldChoice[];
  source: "set" | "stored" | "inferred";
  // The template names this question as the one that holds the document's financial year (documentYearEnd).
  documentYear?: true;
  // What the box says under it, the answer it starts with, and whether it may stay blank.
  help?: string;
  usual?: string;
  optional?: true;
  // Made by somebody in the text itself (own-fields/), which is where it is changed.
  own?: true;
};
