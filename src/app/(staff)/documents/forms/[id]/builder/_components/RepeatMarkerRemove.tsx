"use client";

import { startTransition, useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { removeRepeatSectionAction } from "../actions/remove-repeat-section-action";
import type { FormActionState } from "../../../_lib/form-action-state";

// Removes a repeating section's two markers after a question. The questions inside stay on the form.
export function RepeatMarkerRemove({ formId, fieldId }: { formId: string; fieldId: string }) {
  const [state, action, pending] = useActionState<FormActionState, FormData>(removeRepeatSectionAction, null);
  const [asking, setAsking] = useState(false);
  const error = state && !state.ok ? state.error : null;
  const confirm = () => {
    const data = new FormData();
    data.set("formId", formId);
    data.set("fieldId", fieldId);
    startTransition(() => action(data));
  };
  return (
    <>
      <Button type="button" size="sm" variant="danger" onClick={() => setAsking(true)}>
        Remove section
      </Button>
      <ConfirmDialog
        open={asking}
        title="Remove this repeating section?"
        confirmLabel="Remove section"
        danger
        pending={pending}
        error={error}
        onConfirm={confirm}
        onCancel={() => setAsking(false)}
      >
        <p>The start and end markers go. The questions inside the section stay on the form, outside it.</p>
      </ConfirmDialog>
    </>
  );
}
