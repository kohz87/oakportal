import type { FormStateLike } from "./form-state-like";
import { failedFieldKeys } from "./failed-field-keys";
import { formSummaryLines } from "./form-summary-lines";

export interface FormErrorProps {
  state: FormStateLike;
  // Field keys the form renders inline (FieldMessages and the like). Their messages are not repeated here.
  shownKeys?: readonly string[];
  // Summary-only mode: the form renders every field message inline, so only the "N fields need attention" line shows.
  summaryOnly?: boolean;
}

// The message block under a form, one alert so it scrolls into view as a whole: the summary, then the message of each
// field the form does not render itself, each once. With no shownKeys every field message is listed here.
// Empty (hidden) when there is nothing to say.
export function FormError({ state, shownKeys = [], summaryOnly = false }: FormErrorProps) {
  const keys = summaryOnly ? failedFieldKeys(state) : shownKeys;
  const lines = formSummaryLines(state, keys);
  return (
    <div className="form-error full" role="alert">
      {lines.map((line) => (
        <div key={line}>{line}</div>
      ))}
    </div>
  );
}
