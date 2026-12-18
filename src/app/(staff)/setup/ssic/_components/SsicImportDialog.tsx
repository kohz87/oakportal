"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { SsicImportForm } from "./SsicImportForm";

// Opens the CSV import as a dialog.
export function SsicImportDialog() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button icon="upload" onClick={() => setOpen(true)}>
        Import CSV
      </Button>
      <Dialog open={open} onClose={close} label="Import SSIC codes">
        <h2>Import SSIC codes</h2>
        <SsicImportForm onDone={close} />
      </Dialog>
    </>
  );
}
