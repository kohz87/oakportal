// The mark on the {{key}} text of a template, or on a live field, that says how the field prints its value.
export const FIELD_LOOK = "fieldLook";

export const FIELD_CASES = ["upper", "title"] as const;
export type FieldCase = (typeof FIELD_CASES)[number];

// date: the pattern a date prints in, built of day, month, year and weekday parts (is-field-date-pattern.ts). letterCase: null prints the value as it is typed. paragraphs: a blank line in the value
// starts a new paragraph, as the wording of a resolution does in a Word template.
export type FieldLook = { date: string | null; letterCase: FieldCase | null; paragraphs: boolean };
