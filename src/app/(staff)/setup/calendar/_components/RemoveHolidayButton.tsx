"use client";

import { ConfirmActionButton } from "../../../_shared/ConfirmActionButton";
import { removeHolidayAction } from "../actions/remove-holiday-action";

export interface RemoveHolidayButtonProps {
  calendarId: string;
  date: string;
  name: string;
}

// Removes one holiday after a confirmation dialog. A refusal shows in the dialog.
export function RemoveHolidayButton({ calendarId, date, name }: RemoveHolidayButtonProps) {
  return (
    <ConfirmActionButton
      label="Remove"
      size="sm"
      variant="ghost"
      danger
      action={removeHolidayAction}
      fields={{ calendarId, date }}
      title={"Remove " + name + "?"}
      confirmLabel="Remove holiday"
    >
      <p>{name} will be taken out of this calendar.</p>
    </ConfirmActionButton>
  );
}
