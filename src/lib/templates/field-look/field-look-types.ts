import type { FieldDatePattern } from "./date-patterns";

// The mark on the {{key}} text of a template, or on a live field, that says how the field prints its value.
export const FIELD_LOOK = "fieldLook";

export const FIELD_CASES = ["upper", "title"] as const;
export type FieldCase = (typeof FIELD_CASES)[number];

// date: the pattern a date prints in, one of the list. letterCase: null prints the value as it is typed. paragraphs: a blank line in the value
// starts a new paragraph, as the wording of a resolution does in a Word template.
export type FieldLook = { date: FieldDatePattern | null; letterCase: FieldCase | null; paragraphs: boolean };
