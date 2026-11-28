"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { useToastedAction } from "../../../../_shared/use-toasted-action";
import { moveBackToReviewAction } from "../../actions/move-back-to-review-action";
import { IDLE_VAULT_STATE } from "../../_lib/vault-action-state";

export interface VaultMoveBackToReviewButtonProps {
  documentId: string;
}

// For a document filed without reading: undoes it so it returns to "Pending review".
export function VaultMoveBackToReviewButton({ documentId }: VaultMoveBackToReviewButtonProps) {
  const [state, formAction, pending] = useActionState(
    useToastedAction(moveBackToReviewAction, (result) => (result.ok ? null : result.error)),
    IDLE_VAULT_STATE,
  );
  return (
    <form action={formAction} className="acts">
      <input type="hidden" name="documentId" value={documentId} />
      <Button type="submit" disabled={pending}>
        Move back to review
      </Button>
      {state.ok ? null : <span className="vault-bin" role="alert">{state.error}</span>}
    </form>
  );
}
