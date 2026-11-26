"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { AddHolidayForm } from "./AddHolidayForm";

export interface AddHolidayDialogProps {
  calendarId: string;
}

// Opens the add-holiday form.
export function AddHolidayDialog({ calendarId }: AddHolidayDialogProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" icon="plus" onClick={() => setOpen(true)}>
        Add holiday
      </Button>
      <Dialog open={open} onClose={close} label="Add holiday">
        <h2>Add holiday</h2>
        <AddHolidayForm calendarId={calendarId} onDone={close} />
      </Dialog>
    </>
  );
}
