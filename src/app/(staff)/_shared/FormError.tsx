import type { ActionState } from "./action-result";
import { formSummaryText } from "./form-summary-text";

// The message block under a form, one alert so it scrolls into view as a whole. Two or more wrong fields: "N fields need
// attention", then each field's message once. One wrong field: just its message. Otherwise the form-level message.
// Empty (hidden) when there is no error.
export function FormError({ state }: { state: ActionState }) {
  const failed = state && !state.ok ? state : null;
  const summary = formSummaryText(state);
  const messages = failed ? [...new Set(Object.values(failed.fieldErrors).flat())] : [];
  const lines = summary ? [summary, ...messages] : messages.length > 0 ? messages.slice(0, 1) : failed?.error ? [failed.error] : [];
  return (
    <div className="form-error full" role="alert">
      {lines.map((line) => (
        <div key={line}>{line}</div>
      ))}
    </div>
  );
}
