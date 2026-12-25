"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { FormActionButton } from "../../../_shared/FormActionButton";
import { removeOfficerEndAction } from "../actions/remove-officer-end-action";
import { EndOfficerForm } from "./EndOfficerForm";

export interface EndOfficerButtonProps {
  companyId: string;
  officerId: string;
  name: string;
  /** Their end date is still to come, so it can be taken back. */
  leavesLater: boolean;
}

export function EndOfficerButton({ companyId, officerId, name, leavesLater }: EndOfficerButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  // The dialog closes once the date is gone; a refusal stays on screen in it.
  const removeOfficerEnd = useCallback(async (state: ActionState, formData: FormData) => {
    const result = await removeOfficerEndAction(state, formData);
    if (result.ok) setOpen(false);
    return result;
  }, []);
  return (
    <>
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
        End appointment
      </Button>
      <Dialog open={open} onClose={close} label="End appointment">
        <h2>End appointment</h2>
        <EndOfficerForm companyId={companyId} officerId={officerId} name={name} onDone={close}>
          {leavesLater ? <FormActionButton label="Remove end date" doneText="End date removed" action={removeOfficerEnd} fields={{ companyId, officerId }} /> : null}
        </EndOfficerForm>
      </Dialog>
    </>
  );
}
