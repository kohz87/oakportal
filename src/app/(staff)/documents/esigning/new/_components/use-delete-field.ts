"use client";

import { useEffect, useRef } from "react";
import { useToast } from "@/components/ui";
import { removeField } from "../_lib/remove-field";
import type { WizardControls } from "./wizard-controls";

// Deletes the selected field and offers Undo in a toast. Undo restores from the newest wizard state (see restoreDeleted).
export function useDeleteField(ctl: WizardControls): () => void {
  const { toast } = useToast();
  const latest = useRef(ctl);
  useEffect(() => {
    latest.current = ctl;
  });
  return () => {
    const fields = latest.current.latestFields();
    const index = fields.findIndex((field) => field.key === latest.current.state.selectedFieldKey);
    const removed = fields[index];
    if (!removed) return;
    ctl.setFields(removeField(fields, removed.key), true);
    ctl.update({ selectedFieldKey: null });
    toast("Field deleted", {
      key: "wizard-field-deleted",
      action: {
        label: "Undo",
        onClick: () => {
          if (!latest.current.restoreDeleted(removed, index)) toast("The field could not be put back");
        },
      },
    });
  };
}
