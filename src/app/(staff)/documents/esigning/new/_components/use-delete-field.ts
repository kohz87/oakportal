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
    const { state } = latest.current;
    const index = state.fields.findIndex((field) => field.key === state.selectedFieldKey);
    const removed = state.fields[index];
    if (!removed) return;
    ctl.setFields(removeField(state.fields, removed.key), true);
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
