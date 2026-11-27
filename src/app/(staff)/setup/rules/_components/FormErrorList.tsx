import type { ActionState } from "../../../_shared/action-result";
import { formSummaryText } from "../../../_shared/form-summary-text";
import { unmatchedErrorLines } from "../_lib/unmatched-error-lines";

export interface FormErrorListProps {
  state: ActionState<object>;
  // Field keys under these prefixes are shown beside their field, so they are left out here.
  inlinePrefixes?: readonly string[];
}

// The form-level error and any field messages that are not shown beside a field, as one alert so it scrolls into view whole.
export function FormErrorList({ state, inlinePrefixes = [] }: FormErrorListProps) {
  if (!state || state.ok) return null;
  const lines = [formSummaryText(state), ...unmatchedErrorLines(state.fieldErrors, inlinePrefixes)].filter((line) => line !== "");
  if (lines.length === 0) return null;
  return (
    <div className="form-error full" role="alert">
      {lines.map((line, index) => (
        <div key={index}>{line}</div>
      ))}
    </div>
  );
}
