import type { FieldChoice } from "./field-spec";

// The two answers of a yes or no question, as they print. A rule compares with exactly these words.
export const YES_NO_CHOICES: readonly FieldChoice[] = ["Yes", "No"].map((value) => ({ value, label: value }));
