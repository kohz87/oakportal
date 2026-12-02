"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useState } from "react";
import { Button, TextInput } from "@/components/ui";
import { addVaultTagAction } from "../../actions/add-vault-tag-action";
import { IDLE_VAULT_STATE } from "../../_lib/vault-action-state";
import { VaultFormMessage } from "./VaultFormMessage";

// The last chip of the tag row: an Add tag button that opens a one-line form. A tag that exists for the same company is reused.
export function VaultTagForm({ documentId }: { documentId: string }) {
  const { state, blocked, formProps } = useKeptForm(addVaultTagAction, IDLE_VAULT_STATE);
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <Button size="sm" icon="plus" onClick={() => setOpen(true)}>
        Add tag
      </Button>
    );
  }
  return (
    <form {...formProps} className="stack vault-form-tight">
      <input type="hidden" name="documentId" value={documentId} />
      <div className="acts">
        <TextInput name="name" placeholder="Tag, for example FY2026" aria-label="Tag name" maxLength={40} required autoFocus />
        <Button type="submit" size="sm" icon="plus" disabled={blocked}>
          Add
        </Button>
      </div>
      <VaultFormMessage state={state} />
    </form>
  );
}
