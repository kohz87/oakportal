"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { deleteFormDraftAction } from "../actions/delete-form-draft-action";
import type { FormActionState } from "../../../../_lib/form-action-state";

// Deletes the draft and its resume link after a confirmation. The action redirects back to the drafts tab.
export function DeleteDraftButton({ formId, draftId }: { formId: string; draftId: string }) {
  const [state, formAction, pending] = useActionState<FormActionState, FormData>(deleteFormDraftAction, null);
  return (
    <form action={formAction} className="acts" onSubmit={(event) => {
      if (!window.confirm("Delete this draft? The resume link stops working.")) event.preventDefault();
    }}>
      <input type="hidden" name="formId" value={formId} />
      <input type="hidden" name="draftId" value={draftId} />
      <Button type="submit" variant="danger" disabled={pending}>Delete draft</Button>
      {state && !state.ok ? <p role="alert" className="notice">{state.error}</p> : null}
    </form>
  );
}
