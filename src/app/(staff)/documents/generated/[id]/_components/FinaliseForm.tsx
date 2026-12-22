"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "../../../../_shared/action-result";
import { FormError } from "../../../../_shared/FormError";
import { finaliseGeneratedAction } from "../actions/finalise-generated-action";

// Locks a draft and files its PDF in the company vault.
export function FinaliseForm({ documentId, primary = true }: { documentId: string; primary?: boolean }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(finaliseGeneratedAction, null);
  return (
    <form action={formAction} className="acts">
      <input type="hidden" name="documentId" value={documentId} />
      <Button type="submit" variant={primary ? "primary" : "default"} icon="lock" disabled={pending}>
        Finalise
      </Button>
      <FormError state={state} />
    </form>
  );
}

