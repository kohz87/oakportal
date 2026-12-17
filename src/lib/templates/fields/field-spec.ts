// The type of a value a document asks for. "choice" is a value picked from a list (FieldSpec.choices).
export type FieldType = "text" | "textarea" | "date" | "time" | "number" | "currency" | "boolean" | "choice";

export type FieldChoice = { value: string; label: string };

// What a field is, for its control and its printed value. "set" comes from the Oakportal field types card, "stored" from the
// template's own definition, "inferred" from the key or label (an inferred type never blocks a value).
export type FieldSpec = {
  key: string;
  label: string;
  type: FieldType;
  choices: FieldChoice[];
  source: "set" | "stored" | "inferred";
};
