import { formSummaryText } from "../../../../_shared/form-summary-text";
import type { VaultActionState } from "../../_lib/vault-action-state";

export interface VaultFormMessageProps {
  state: VaultActionState;
}

// The result line under a vault form: the success note, or the first error with its field messages.
export function VaultFormMessage({ state }: VaultFormMessageProps) {
  if (state.ok) return state.message ? <p className="mut" role="status">{state.message}</p> : null;
  const fieldMessages = Object.values(state.fieldErrors).flat();
  return (
    <p role="alert" className="vault-bin">
      {formSummaryText(state)}
      {fieldMessages.length > 0 ? <span> {fieldMessages.join(" ")}</span> : null}
    </p>
  );
}
