import type { FormStateLike } from "./form-state-like";
import { formSummaryLines } from "./form-summary-lines";

// The summary for a form as one line of text (see formSummaryLines): the summary, then the messages of any fields the
// form does not render itself (shownKeys are the ones it does). "" when there is nothing to say.
export function formSummaryText(state: FormStateLike, shownKeys: readonly string[]): string {
  const [head, ...rest] = formSummaryLines(state, shownKeys);
  if (head === undefined) return "";
  if (rest.length === 0) return head;
  return head + (/ need attention$/.test(head) ? ": " : " ") + rest.join(" ");
}
