"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { FormError } from "../../../_shared/FormError";
import { removeDirectorFeesAction } from "../actions/remove-director-fees-action";
import type { RemoveDirectorFeesButtonProps } from "./RemoveDirectorFeesButton";

export type RemoveDirectorFeesFormProps = RemoveDirectorFeesButtonProps & { onDone: () => void };

// Asks before one year's directors' fees are removed.
export function RemoveDirectorFeesForm({ companyId, feesId, yearText, onDone }: RemoveDirectorFeesFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(removeDirectorFeesAction, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={formAction} className="co-form">
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="feesId" value={feesId} />
      <p className="foot-note">{"Remove the directors' fees for the year ended " + yearText + "? Documents already made do not change."}</p>
      <FormError state={state} />
      <div className="acts end dlg-foot">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="danger" disabled={pending}>
          {"Remove directors' fees"}
        </Button>
      </div>
    </form>
  );
}
