"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { EditContactDetailForm, type EditContactDetailFormProps } from "./EditContactDetailForm";

export interface EditContactDetailButtonProps {
  contactId: string;
  detail: EditContactDetailFormProps["detail"];
}

// The Edit button on one detail row. Its form opens in a dialog and closes when the detail is saved.
export function EditContactDetailButton({ contactId, detail }: EditContactDetailButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" variant="ghost" className="kv-edit" aria-label={"Edit " + detail.value} onClick={() => setOpen(true)}>
        Edit
      </Button>
      <Dialog open={open} onClose={close} label="Edit detail">
        <h2>Edit detail</h2>
        {open ? <EditContactDetailForm contactId={contactId} detail={detail} onDone={close} /> : null}
      </Dialog>
    </>
  );
}
