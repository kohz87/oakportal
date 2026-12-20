"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { addRepeatSectionAction } from "../actions/add-repeat-section-action";
import type { FormActionState } from "../../../_lib/form-action-state";

// "Add repeating section" at the end of the builder: posts the form id; the server adds the start and end markers with one question.
export function AddRepeatSectionButton({ formId }: { formId: string }) {
  const [state, action, pending] = useActionState<FormActionState, FormData>(addRepeatSectionAction, null);
  useSavedToast(state, "Repeating section added");
  const error = state && !state.ok ? state.error : null;
  return (
    <form action={action} className="add-repeat">
      <input type="hidden" name="formId" value={formId} />
      <Button type="submit" icon="plus" disabled={pending} aria-busy={pending || undefined}>
        Add repeating section
      </Button>
      {error ? <p role="alert" className="field-error">{error}</p> : null}
    </form>
  );
}
