"use client";

import { useContext } from "react";
import { BackScopeContext } from "@/components/ui/back-scope-context";
import { forgetWhileDeleting } from "@/lib/surface/back-trail/forget-while-deleting";
import { ConfirmActionButton } from "@/app/(staff)/_shared/ConfirmActionButton";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { deleteFormDraftAction } from "../actions/delete-form-draft-action";

export interface DeleteDraftButtonProps {
  formId: string;
  draftId: string;
  /** On the draft's own page: after deleting, go back to the form's drafts tab. */
  backToList?: boolean;
}

// Deletes the draft, its resume link and its files, after asking why. The reason is kept in the audit history. On the draft's own page
// the action redirects to the drafts tab (the table row uses DeleteDraftDialog).
export function DeleteDraftButton({ formId, draftId, backToList = false }: DeleteDraftButtonProps) {
  const scope = useContext(BackScopeContext);
  return (
    <ConfirmActionButton
      label="Delete draft"
      variant="danger"
      danger
      action={async (_state: ActionState, formData: FormData) => {
        const result = await forgetWhileDeleting(scope, "/documents/forms/" + formId + "/drafts/" + draftId, () => deleteFormDraftAction(null, formData));
        // A success redirects (on the draft's page), so only a failure or a plain success comes back here.
        return result && !result.ok ? result : { ok: true };
      }}
      fields={backToList ? { formId, draftId, back: "drafts" } : { formId, draftId }}
      title="Delete this draft?"
      confirmLabel="Delete draft"
      reasonLabel="Why are you deleting it?"
      doneMessage="Draft deleted"
    >
      <p>The resume link stops working, and what the person has filled in so far and any files they added are removed. This cannot be undone.</p>
    </ConfirmActionButton>
  );
}
