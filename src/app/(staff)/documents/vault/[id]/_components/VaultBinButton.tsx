"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { useToastedAction } from "../../../../_shared/use-toasted-action";
import { setVaultDeletedAction } from "../../actions/set-vault-deleted-action";
import { IDLE_VAULT_STATE } from "../../_lib/vault-action-state";

export interface VaultBinButtonProps {
  documentId: string;
  deleted: boolean;
}

// Moves the document to the bin, or restores it from the bin.
export function VaultBinButton({ documentId, deleted }: VaultBinButtonProps) {
  const [state, formAction, pending] = useActionState(useToastedAction(setVaultDeletedAction, (result) => (result.ok ? null : result.error)), IDLE_VAULT_STATE);
  return (
    <form action={formAction} className="acts">
      <input type="hidden" name="documentId" value={documentId} />
      <input type="hidden" name="mode" value={deleted ? "restore" : "delete"} />
      <Button type="submit" icon={deleted ? "check" : "alert"} disabled={pending}>
        {deleted ? "Restore" : "Move to bin"}
      </Button>
      {state.ok ? null : <span className="vault-bin" role="alert">{state.error}</span>}
    </form>
  );
}
