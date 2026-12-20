"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Field } from "@/components/ui/Field";
import { TextArea } from "@/components/ui/TextArea";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { deleteAttachmentAction } from "../actions/delete-attachment-action";

// Removes one file from a response after a required reason. The file is gone from the response and from storage.
export function DeleteAttachmentButton({ formId, submissionId, uploadId, name }: { formId: string; submissionId: string; uploadId: string; name: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [state, formAction, pending] = useActionState<FormActionState, FormData>(deleteAttachmentAction, null);
  return (
    <>
      <Button variant="danger" size="sm" onClick={() => setOpen(true)}>
        Remove
      </Button>
      <ConfirmDialog
        open={open}
        title={"Remove " + name + "?"}
        confirmLabel="Remove file"
        danger
        pending={pending}
        error={state && !state.ok ? state.error : null}
        confirmDisabled={reason.trim().length < 3}
        onConfirm={() => {
          const form = document.getElementById("delete-attachment-" + uploadId) as HTMLFormElement | null;
          form?.requestSubmit();
        }}
        onCancel={() => setOpen(false)}
      >
        <p>The file is removed from this response and cannot be recovered.</p>
        <form id={"delete-attachment-" + uploadId} action={formAction}>
          <input type="hidden" name="formId" value={formId} />
          <input type="hidden" name="submissionId" value={submissionId} />
          <input type="hidden" name="uploadId" value={uploadId} />
          <Field label="Why are you removing it?">
            <TextArea name="reason" rows={2} value={reason} onChange={(event) => setReason(event.target.value)} />
          </Field>
        </form>
      </ConfirmDialog>
    </>
  );
}
