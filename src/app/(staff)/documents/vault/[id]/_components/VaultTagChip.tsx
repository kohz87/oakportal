"use client";

import { useActionState } from "react";
import { Button, Pill, type PillTone } from "@/components/ui";
import { removeVaultTagAction } from "../../actions/remove-vault-tag-action";
import { IDLE_VAULT_STATE } from "../../_lib/vault-action-state";

export interface VaultTagChipProps {
  documentId: string;
  tagId: string;
  name: string;
  tone: PillTone;
}

// A tag on the document, with a remove button.
export function VaultTagChip({ documentId, tagId, name, tone }: VaultTagChipProps) {
  const [, formAction, pending] = useActionState(removeVaultTagAction, IDLE_VAULT_STATE);
  return (
    <form action={formAction} className="acts">
      <input type="hidden" name="documentId" value={documentId} />
      <input type="hidden" name="tagId" value={tagId} />
      <Pill tone={tone}>{name}</Pill>
      <Button type="submit" size="sm" disabled={pending} aria-label={"Remove tag " + name} title={"Remove tag " + name}>
        Remove
      </Button>
    </form>
  );
}
