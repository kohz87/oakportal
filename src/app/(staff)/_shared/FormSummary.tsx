import type { FormStateLike } from "./form-state-like";
import { formSummaryTop } from "./form-summary-top";

export interface FormSummaryProps {
  state: FormStateLike;
  // Field keys the form shows beside their inputs; their messages are not repeated here.
  shownKeys?: readonly string[];
  className?: string;
}

// The summary at the top of a form after a failed save. It is a status, not an alert: the messages beside the fields are
// the alerts, so a dialog scrolls to the first field, which is also where focus goes. With no field message, focus goes to
// this summary instead (the hook finds it by data-form-summary). Renders nothing when all is well.
export function FormSummary({ state, shownKeys = [], className = "form-error full" }: FormSummaryProps) {
  const lines = formSummaryTop(state, shownKeys);
  if (lines.length === 0) return null;
  return (
    <div className={className} role="status" tabIndex={-1} data-form-summary="">
      {lines.map((line) => (
        <div key={line}>{line}</div>
      ))}
    </div>
  );
}
