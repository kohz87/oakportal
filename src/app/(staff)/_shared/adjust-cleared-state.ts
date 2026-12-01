import { ALL_FIXED_MESSAGE } from "./all-fixed-message";
import type { FormStateLike } from "./form-state-like";

// What a failed result says once some of its fields were corrected: the person typed in them and their messages went (see
// hideFieldErrors). Exactly the keys that were cleared are dropped from the field errors, so the "N fields need attention" count
// is the number of fields still wrong. When none is left the summary says "All fixed" and stays until the next save, so the form
// below it does not move. A refusal or conflict that is not about fields keeps its own message. Returns the same object when
// nothing changed.
export function adjustClearedState<S extends FormStateLike>(state: S, clearedKeys: readonly string[]): S {
  if (!state || state.ok || clearedKeys.length === 0) return state;
  const wrong = (errors: Record<string, string[]>) => Object.values(errors).filter((messages) => messages.length > 0).length;
  const before = state.fieldErrors ?? {};
  const total = wrong(before);
  if (total === 0) return state;
  const remaining = Object.fromEntries(Object.entries(before).filter(([key]) => !clearedKeys.includes(key)));
  const left = wrong(remaining);
  if (left === total) return state;
  if (left === 0) {
    const about = state.error ?? "";
    const aboutFields = about === "" || /^(\d+ fields? needs? attention|Some (fields|answers).*)$/.test(about) || Object.values(before).some((messages) => messages.includes(about));
    return { ...state, error: aboutFields ? ALL_FIXED_MESSAGE : about, fieldErrors: {} };
  }
  const error = /^\d+ fields need attention$/.test(state.error ?? "") ? (left === 1 ? "1 field needs attention" : left + " fields need attention") : state.error;
  return { ...state, error, fieldErrors: remaining };
}
