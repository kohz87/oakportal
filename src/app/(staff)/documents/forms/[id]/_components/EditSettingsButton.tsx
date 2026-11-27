"use client";

import { useState, type ReactNode } from "react";
import { Button, Dialog } from "@/components/ui";

// "Edit settings": opens the editable name, description and tags in a dialog.
export function EditSettingsButton({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        Edit settings
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Edit settings">
        <h2>Edit settings</h2>
        {children}
        <div className="acts">
          <Button onClick={() => setOpen(false)}>Close</Button>
        </div>
      </Dialog>
    </>
  );
}
