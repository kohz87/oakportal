import type { AnswerField } from "./answer-types";

// What a field check may need beside the field and the answer: the other answers (an entry's own, inside a repeat section),
// the other fields, today's date (YYYY-MM-DD, Singapore) and whether this is a half-finished save (nothing is required then).
// Every key is optional, and a caller that passes none gets the check it always had.
export interface FieldAnswerContext {
  answers?: Record<string, unknown>;
  fields?: AnswerField[];
  today?: string;
  partial?: boolean;
}
