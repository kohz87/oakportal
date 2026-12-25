// One question as it was asked, kept with a response in FormSubmission.askedQuestions as { v: 1, questions: [...] }, in the order of the
// form (and maybeReworded: true, see maybeRewordedWhileAnswering). Page breaks and repeating-section markers are kept too: they carry the section titles.
export interface AskedQuestion {
  key: string;
  type: string;
  label: string | null;
  inputType?: string;
  /** The hint of a repeating section, or the text of an information block the PDF prints. */
  subtext?: string;
  /** The choices offered, in the shape a question stores them. */
  choices?: unknown[];
  /** How many choices of a long list were left out: only the ones picked are kept (see keptChoices). */
  choicesLeftOut?: number;
  /** The few stored rules that decide how an answer is worded or laid out. */
  rules?: Record<string, unknown>;
  /** The answer is an ID number: it is never read out, whatever the question is called today. */
  idNumber?: true;
}
