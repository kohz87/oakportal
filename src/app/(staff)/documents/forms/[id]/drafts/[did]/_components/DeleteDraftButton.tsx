"use client";

import { ConfirmActionButton } from "@/app/(staff)/_shared/ConfirmActionButton";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { deleteFormDraftAction } from "../actions/delete-form-draft-action";

// Deletes the draft and its resume link, after a confirmation dialog. The action redirects back to the drafts tab.
export function DeleteDraftButton({ formId, draftId }: { formId: string; draftId: string }) {
  return (
    <ConfirmActionButton
      label="Delete draft"
      variant="danger"
      danger
      action={async (_state: ActionState, formData: FormData) => {
        const result = await deleteFormDraftAction(null, formData);
        // A success redirects, so only a failure comes back here.
        return result && !result.ok ? result : { ok: true };
      }}
      fields={{ formId, draftId }}
      title="Delete this draft?"
      confirmLabel="Delete draft"
    >
      <p>The resume link stops working and what the person has filled in so far is removed.</p>
    </ConfirmActionButton>
  );
}
