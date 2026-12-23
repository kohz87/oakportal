// How a question stands: open is a blank on the page, filled has an answer, and quiet has none and leaves nothing blank (it only decides a section, say).
export type AnswerMark = "open" | "filled" | "quiet";

// open: the questions the page shows a blank for (openQuestions).
export function answerMark(open: ReadonlySet<string>, key: string, value: string): AnswerMark {
  if (open.has(key)) return "open";
  return value.trim() === "" ? "quiet" : "filled";
}
