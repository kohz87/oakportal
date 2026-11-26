// The input name of one answer. The prefix keeps answers apart from the form's own controls (draft, link, respondent).
export function answerInputName(key: string): string {
  return "answer:" + key;
}
