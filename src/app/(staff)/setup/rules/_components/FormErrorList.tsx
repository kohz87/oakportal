import type { ActionState } from "../../../_shared/action-result";
import { unmatchedErrorLines } from "../_lib/unmatched-error-lines";

export interface FormErrorListProps {
  state: ActionState<object>;
  // Field keys under these prefixes are shown beside their field, so they are left out here.
  inlinePrefixes?: readonly string[];
}

// The form-level error and any field messages that are not shown beside a field.
export function FormErrorList({ state, inlinePrefixes = [] }: FormErrorListProps) {
  if (!state || state.ok) return null;
  const lines = [state.error, ...unmatchedErrorLines(state.fieldErrors, inlinePrefixes)];
  return (
    <>
      {lines.map((line, index) => (
        <p key={index} className="form-error full" role={index === 0 ? "alert" : undefined}>{line}</p>
      ))}
    </>
  );
}
