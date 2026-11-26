"use client";

import { useActionState } from "react";
import { Button, Card } from "@/components/ui";
import { DuplicateAction } from "@/generated/prisma/enums";
import { decideVaultDuplicateAction } from "../../actions/decide-vault-duplicate-action";
import { IDLE_VAULT_STATE } from "../../_lib/vault-action-state";
import { VaultFormMessage } from "./VaultFormMessage";

export interface VaultDuplicateCardProps {
  documentId: string;
  originalName: string | null;
  originalId: string | null;
  reason: string | null;
}

// Shown when the file bytes match another document. The person decides; nothing is removed.
export function VaultDuplicateCard({ documentId, originalName, originalId, reason }: VaultDuplicateCardProps) {
  const [state, formAction, pending] = useActionState(decideVaultDuplicateAction, IDLE_VAULT_STATE);
  return (
    <Card title="Possible duplicate" subtitle={reason ?? "The file matches another document."}>
      <form action={formAction} className="stack vault-form">
        <input type="hidden" name="documentId" value={documentId} />
        <p className="mut">
          {originalId && originalName ? <>Same file as <a href={"/documents/vault/" + originalId}>{originalName}</a>.</> : "The original was removed from the vault."}
        </p>
        <div className="acts">
          <Button type="submit" name="decision" value={DuplicateAction.CONFIRM_DUPLICATE} disabled={pending}>
            Confirm duplicate
          </Button>
          <Button type="submit" name="decision" value={DuplicateAction.REJECT_DUPLICATE} disabled={pending}>
            Not a duplicate
          </Button>
          <Button type="submit" name="decision" value={DuplicateAction.MARK_AS_NEW_VERSION} disabled={pending}>
            Mark as new version
          </Button>
        </div>
        <VaultFormMessage state={state} />
      </form>
    </Card>
  );
}
