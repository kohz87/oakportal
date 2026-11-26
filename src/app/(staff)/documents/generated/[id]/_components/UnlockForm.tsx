"use client";

import { useActionState } from "react";
import { Button, Field, TextArea } from "@/components/ui";
import type { ActionState } from "../../../../_shared/action-result";
import { FormError } from "../../../../_shared/FormError";
import { unlockGeneratedAction } from "../actions/unlock-generated-action";

// Puts a finalised document back to draft. The reason is required.
export function UnlockForm({ documentId }: { documentId: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(unlockGeneratedAction, null);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="documentId" value={documentId} />
      <Field label="Reason for unlocking">
        <TextArea name="reason" rows={2} required minLength={3} placeholder="For example: client changed the fee" />
      </Field>
      <Button type="submit" disabled={pending}>
        Unlock
      </Button>
      <FormError state={state} />
    </form>
  );
}

