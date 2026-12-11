// A choice as an answer is read against it: a bare text, or a stored value with the wording shown for it.
export type ChoiceText = string | { value: string; label: string };

// The choices a response is read against: those of the question itself, and those of every question by its key (a repeating
// entry's values are read against the question that has the same key as the entry's field).
export interface AnswerChoices {
  choices: readonly ChoiceText[];
  byKey: Readonly<Record<string, readonly ChoiceText[]>>;
}
