import { ALL_FIXED_MESSAGE } from "./all-fixed-message";
import type { FormStateLike } from "./form-state-like";

// The lines a form shows for the whole submit, each message once. The summary comes first ("N fields need attention", a
// single wrong field's own message, or a non-field error). Then come the messages of fields the form does NOT render
// inline (shownKeys lists the ones it does), so no message is ever lost and none is said twice. The summary is left out
// when it is only the generic "Some fields are invalid" (the fields speak for themselves) or when it repeats a message
// that is already shown inline beside its field. "All fixed" is never a line here: it is good news, shown only by FormSummary (see
// formSummaryTop), so a plain error message never shows it as an error.
export function formSummaryLines(state: FormStateLike, shownKeys: readonly string[]): string[] {
  if (!state || state.ok) return [];
  const error = state.error === ALL_FIXED_MESSAGE ? "" : (state.error ?? "");
  const shown = new Set(shownKeys);
  const entries = Object.entries(state.fieldErrors ?? {}).filter(([, messages]) => messages.length > 0);
  const shownMessages = new Set(entries.filter(([key]) => shown.has(key)).flatMap(([, messages]) => messages));
  const unshown = entries.filter(([key]) => !shown.has(key)).flatMap(([, messages]) => messages);
  const generic = /^Some (fields|answers)/.test(error) && entries.length > 0;
  const keepSummary = error !== "" && !generic && !shownMessages.has(error);
  return [...new Set([...(keepSummary ? [error] : []), ...unshown])];
}
