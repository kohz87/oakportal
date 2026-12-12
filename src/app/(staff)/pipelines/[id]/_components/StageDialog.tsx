"use client";

import { useState } from "react";
import { Button, Dialog, type SelectOption } from "@/components/ui";
import type { DraftRow } from "../_lib/to-draft-rows";
import { StageForm } from "./StageForm";

export interface StageDialogProps {
  versionId: string;
  stage?: DraftRow;
  options: SelectOption[];
  label: string;
  size?: "sm" | "md";
}

// A button that opens the stage form in a dialog.
export function StageDialog({ versionId, stage, options, label, size }: StageDialogProps) {
  const [open, setOpen] = useState(false);
  const title = stage ? "Edit stage" : "Add a stage";
  return (
    <>
      <Button size={size} onClick={() => setOpen(true)}>{label}</Button>
      <Dialog open={open} onClose={() => setOpen(false)} label={title}>
        <h2>{title}</h2>
        <StageForm
          versionId={versionId}
          stage={stage}
          branchOptions={options}
          onDone={() => setOpen(false)}
          onCancel={() => setOpen(false)}
        />
      </Dialog>
    </>
  );
}
