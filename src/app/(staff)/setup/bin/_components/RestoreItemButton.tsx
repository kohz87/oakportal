"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { DeletedKind } from "@/server/recycle-bin/deleted-kinds";
import type { ActionState } from "../../../_shared/action-result";
import { restoreDeletedItemAction } from "../actions/restore-deleted-item-action";

export interface RestoreItemButtonProps {
  kind: DeletedKind;
  id: string;
}

// Restores one record from the bin and shows the failure message, if any, next to the button.
export function RestoreItemButton({ kind, id }: RestoreItemButtonProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(restoreDeletedItemAction, null);
  return (
    <form action={formAction} className="acts">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <Button type="submit" size="sm" icon="check" disabled={pending}>
        Restore
      </Button>
      {state && !state.ok ? <span className="form-error" role="alert">{state.error}</span> : null}
    </form>
  );
}
