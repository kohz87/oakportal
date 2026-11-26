"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { AddCalendarForm } from "./AddCalendarForm";

// Opens the add-calendar form.
export function AddCalendarDialog() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>
        Add business calendar
      </Button>
      <Dialog open={open} onClose={close} label="Add business calendar">
        <h2>Add business calendar</h2>
        <AddCalendarForm onDone={close} />
      </Dialog>
    </>
  );
}
