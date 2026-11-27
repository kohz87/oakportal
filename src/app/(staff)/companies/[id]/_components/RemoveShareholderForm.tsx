"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { removeShareholderAction } from "../actions/remove-shareholder-action";
import { formErrorText } from "./form-error-text";
import { FormMessage } from "./FormMessage";

export interface RemoveShareholderFormProps {
  companyId: string;
  shareholderId: string;
  name: string;
  onDone: () => void;
}

export function RemoveShareholderForm({ companyId, shareholderId, name, onDone }: RemoveShareholderFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(removeShareholderAction, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={formAction} className="co-form">
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="shareholderId" value={shareholderId} />
      <p className="foot-note">{"Remove " + name + " from the shareholders? The details stay in the audit history."}</p>
      <FormMessage message={formErrorText(state)} />
      <div className="acts end dlg-foot">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="danger" disabled={pending}>
          Remove shareholder
        </Button>
      </div>
    </form>
  );
}
