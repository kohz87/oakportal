// How a question stands: open is a blank on the page or an answer that can't be used, filled has an answer, and quiet has none and leaves nothing blank (it only decides a section, say).
export type AnswerMark = "open" | "filled" | "quiet";

// open: the questions the page shows a blank for (openQuestions).
// problem: what is wrong with the answer, which is as open as none.
export function answerMark(open: ReadonlySet<string>, key: string, value: string, problem?: string): AnswerMark {
  if (open.has(key) || problem) return "open";
  return value.trim() === "" ? "quiet" : "filled";
}
