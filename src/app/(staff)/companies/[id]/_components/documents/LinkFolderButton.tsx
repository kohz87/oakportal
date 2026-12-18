"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { FolderChooser } from "./FolderChooser";

export interface LinkFolderButtonProps {
  companyId: string;
  label: string;
  /** Called once a folder was linked or created, after the dialog closes. */
  onLinked?: () => void;
}

// The "Link a folder" button; the choice opens in a dialog.
export function LinkFolderButton({ companyId, label, onLinked }: LinkFolderButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        {label}
      </Button>
      {/* A search box and a folder name are not work to lose, so closing never asks. */}
      <Dialog open={open} onClose={close} label={label} keepWhenTyped>
        <h2>{label}</h2>
        {open ? <FolderChooser companyId={companyId} onDone={() => { close(); onLinked?.(); }} /> : null}
        <div className="acts end">
          <Button onClick={close}>Close</Button>
        </div>
      </Dialog>
    </>
  );
}
