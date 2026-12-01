// The choices a response is read against: those of the question itself, and those of every question by its key (a repeating
// entry's values are read against the question that has the same key as the entry's field).
export interface AnswerChoices {
  choices: readonly string[];
  byKey: Readonly<Record<string, readonly string[]>>;
}
