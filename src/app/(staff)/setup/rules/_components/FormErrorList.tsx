import type { ActionState } from "../../../_shared/action-result";
import { formSummaryLines } from "../../../_shared/form-summary-lines";

export interface FormErrorListProps {
  state: ActionState<object>;
  // Field keys under these prefixes are shown beside their field, so they are left out here.
  inlinePrefixes?: readonly string[];
}

// The summary and any field messages that are not shown beside a field, as one alert so it scrolls into view whole.
export function FormErrorList({ state, inlinePrefixes = [] }: FormErrorListProps) {
  if (!state || state.ok) return null;
  const inline = Object.keys(state.fieldErrors).filter((key) => inlinePrefixes.some((prefix) => key.startsWith(prefix)));
  const lines = formSummaryLines(state, inline);
  if (lines.length === 0) return null;
  return (
    <div className="form-error full" role="alert">
      {lines.map((line) => (
        <div key={line}>{line}</div>
      ))}
    </div>
  );
}
