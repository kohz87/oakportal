import { formSummaryText } from "../../../../_shared/form-summary-text";
import type { VaultActionState } from "../../_lib/vault-action-state";

export interface VaultFormMessageProps {
  state: VaultActionState;
  /** Field keys the form shows beside their inputs, so their messages are not repeated here. */
  shownKeys?: readonly string[];
}

// The result line under a vault form: the success note, or the summary with each field message once.
export function VaultFormMessage({ state, shownKeys = [] }: VaultFormMessageProps) {
  if (state.ok) return state.message ? <p className="mut" role="status">{state.message}</p> : null;
  return (
    <p role="alert" className="vault-bin">
      {formSummaryText(state, shownKeys)}
    </p>
  );
}
