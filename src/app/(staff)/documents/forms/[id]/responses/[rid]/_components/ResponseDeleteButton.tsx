"use client";

import { useActionState, useContext, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Field } from "@/components/ui/Field";
import { BackScopeContext } from "@/components/ui/back-scope-context";
import { MoreMenu } from "@/components/ui/MoreMenu";
import { TextArea } from "@/components/ui/TextArea";
import { forgetWhileDeleting } from "@/lib/surface/back-trail/forget-while-deleting";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { deleteResponseAction } from "../actions/delete-response-action";

// Deletes this response after a required reason, from the page's More menu. A successful delete redirects back to the list.
export function ResponseDeleteButton({ formId, submissionId }: { formId: string; submissionId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const scope = useContext(BackScopeContext);
  const [state, formAction, pending] = useActionState<FormActionState, FormData>(
    (previous, formData) =>
      forgetWhileDeleting(scope, "/documents/forms/" + formId + "/responses/" + submissionId, () => deleteResponseAction(previous, formData)),
    null,
  );
  return (
    <>
      <MoreMenu label="More actions">
        {(close) => (
          <div className="pop-form">
            <Button
              variant="danger"
              onClick={() => {
                close();
                setOpen(true);
              }}
            >
              Delete response
            </Button>
          </div>
        )}
      </MoreMenu>
      <ConfirmDialog
        open={open}
        title="Delete this response?"
        confirmLabel="Delete response"
        danger
        pending={pending}
        error={state && !state.ok ? state.error : null}
        confirmDisabled={reason.trim().length < 3}
        onConfirm={() => {
          const form = document.getElementById("delete-response-form") as HTMLFormElement | null;
          form?.requestSubmit();
        }}
        onCancel={() => setOpen(false)}
      >
        <p>Its uploaded files are removed and cannot be recovered.</p>
        <form id="delete-response-form" action={formAction}>
          <input type="hidden" name="formId" value={formId} />
          <input type="hidden" name="submissionId" value={submissionId} />
          <Field label="Why are you deleting it?">
            <TextArea name="reason" rows={2} value={reason} onChange={(event) => setReason(event.target.value)} />
          </Field>
        </form>
      </ConfirmDialog>
    </>
  );
}
