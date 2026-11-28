"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { useToastedAction } from "../../../../_shared/use-toasted-action";
import { fileWithoutReadingAction } from "../../actions/file-without-reading-action";
import { IDLE_VAULT_STATE } from "../../_lib/vault-action-state";

export interface VaultFileWithoutReadingButtonProps {
  documentId: string;
  /** The only head action of the page (no "Enter details" or "Review and approve" beside it): shown as the primary button. */
  primary?: boolean;
}

// For a pending document that needs no financial reading: files it so it leaves "Pending review".
export function VaultFileWithoutReadingButton({ documentId, primary = false }: VaultFileWithoutReadingButtonProps) {
  const [state, formAction, pending] = useActionState(
    useToastedAction(fileWithoutReadingAction, (result) => (result.ok ? null : result.error)),
    IDLE_VAULT_STATE,
  );
  return (
    <form action={formAction} className="acts">
      <input type="hidden" name="documentId" value={documentId} />
      <Button type="submit" icon="check" variant={primary ? "primary" : undefined} disabled={pending}>
        File without reading
      </Button>
      {state.ok ? null : <span className="vault-bin" role="alert">{state.error}</span>}
    </form>
  );
}
