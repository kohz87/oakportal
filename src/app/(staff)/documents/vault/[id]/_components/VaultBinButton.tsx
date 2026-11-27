"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui";
import { useToastedAction } from "../../../../_shared/use-toasted-action";
import { setVaultDeletedAction } from "../../actions/set-vault-deleted-action";
import { IDLE_VAULT_STATE } from "../../_lib/vault-action-state";

export interface VaultBinButtonProps {
  documentId: string;
  deleted: boolean;
  /** Set when shown inside a "…" menu: a plain menu row (red for the destructive one) instead of a button. */
  inMenu?: boolean;
  /** In a menu: called when the action finishes without an error, so the menu closes. */
  onDone?: () => void;
}

// Moves the document to the bin, or restores it from the bin.
export function VaultBinButton({ documentId, deleted, inMenu = false, onDone }: VaultBinButtonProps) {
  const [state, formAction, pending] = useActionState(useToastedAction(setVaultDeletedAction, (result) => (result.ok ? null : result.error)), IDLE_VAULT_STATE);
  const wasPending = useRef(false);
  useEffect(() => {
    if (wasPending.current && !pending && state.ok) onDone?.();
    wasPending.current = pending;
  }, [pending, state.ok, onDone]);
  const label = deleted ? "Restore" : "Move to bin";
  if (inMenu) {
    return (
      <form action={formAction}>
        <input type="hidden" name="documentId" value={documentId} />
        <input type="hidden" name="mode" value={deleted ? "restore" : "delete"} />
        <button type="submit" className={deleted ? undefined : "pop-out"} disabled={pending}>
          {label}
        </button>
      </form>
    );
  }
  return (
    <form action={formAction} className="acts">
      <input type="hidden" name="documentId" value={documentId} />
      <input type="hidden" name="mode" value={deleted ? "restore" : "delete"} />
      <Button type="submit" icon={deleted ? "check" : "alert"} disabled={pending}>
        {label}
      </Button>
      {state.ok ? null : <span className="vault-bin" role="alert">{state.error}</span>}
    </form>
  );
}
