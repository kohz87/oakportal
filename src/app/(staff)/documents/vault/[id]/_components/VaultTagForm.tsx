"use client";

import { useActionState } from "react";
import { Button, TextInput } from "@/components/ui";
import { addVaultTagAction } from "../../actions/add-vault-tag-action";
import { IDLE_VAULT_STATE } from "../../_lib/vault-action-state";
import { VaultFormMessage } from "./VaultFormMessage";

// Adds a tag. A tag that exists for the same company is reused.
export function VaultTagForm({ documentId }: { documentId: string }) {
  const [state, formAction, pending] = useActionState(addVaultTagAction, IDLE_VAULT_STATE);
  return (
    <form action={formAction} className="stack vault-form-tight">
      <input type="hidden" name="documentId" value={documentId} />
      <div className="acts">
        <TextInput name="name" placeholder="Add a tag, for example FY2026" aria-label="Tag name" maxLength={40} required />
        <Button type="submit" icon="plus" disabled={pending}>
          Add tag
        </Button>
      </div>
      <VaultFormMessage state={state} />
    </form>
  );
}
