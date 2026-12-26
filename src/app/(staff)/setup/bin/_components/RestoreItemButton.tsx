"use client";

import { useActionState } from "react";
import { Button, useToast } from "@/components/ui";
import type { DeletedKind } from "@/server/recycle-bin/deleted-kinds";
import type { ActionState } from "../../../_shared/action-result";
import { restoreDeletedItemAction } from "../actions/restore-deleted-item-action";

export interface RestoreItemButtonProps {
  kind: DeletedKind;
  id: string;
  label: string;
}

// Restores one record from the bin and shows the failure message, if any, next to the button. What came back with it, or could not, is said in a toast: the row is gone by then.
export function RestoreItemButton({ kind, id, label }: RestoreItemButtonProps) {
  const { toast } = useToast();
  const [state, formAction, pending] = useActionState<ActionState, FormData>(async (previous, formData) => {
    const result = await restoreDeletedItemAction(previous, formData);
    if (result.ok && result.message) toast("Restored " + label + ". " + result.message);
    return result;
  }, null);
  return (
    <form action={formAction} className="acts">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <Button type="submit" size="sm" disabled={pending}>
        Restore
      </Button>
      {state && !state.ok ? <span className="form-error" role="alert">{state.error}</span> : null}
    </form>
  );
}
