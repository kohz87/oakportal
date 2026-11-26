"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { unlinkVaultDocumentAction } from "../../actions/unlink-vault-document-action";
import { IDLE_VAULT_STATE } from "../../_lib/vault-action-state";

export interface VaultUnlinkButtonProps {
  documentId: string;
  linkId: string;
}

// Removes one link from this document.
export function VaultUnlinkButton({ documentId, linkId }: VaultUnlinkButtonProps) {
  const [, formAction, pending] = useActionState(unlinkVaultDocumentAction, IDLE_VAULT_STATE);
  return (
    <form action={formAction}>
      <input type="hidden" name="documentId" value={documentId} />
      <input type="hidden" name="linkId" value={linkId} />
      <Button type="submit" size="sm" disabled={pending}>
        Remove link
      </Button>
    </form>
  );
}
