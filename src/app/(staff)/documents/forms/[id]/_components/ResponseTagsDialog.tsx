"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { TextArea } from "@/components/ui/TextArea";
import type { FormActionState } from "@/app/(staff)/documents/forms/_lib/form-action-state";
import { setResponseTagsAction } from "../actions/set-response-tags-action";

// The tags of one response in one box, one per line or comma-separated. Saving closes the dialog; a refusal stays open with the reason.
export function ResponseTagsDialog({
  formId,
  submissionId,
  tags,
  open,
  onClose,
}: {
  formId: string;
  submissionId: string;
  tags: readonly string[];
  open: boolean;
  onClose: () => void;
}) {
  const [state, formAction, pending] = useActionState<FormActionState, FormData>(setResponseTagsAction, null);
  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);
  return (
    <Dialog open={open} onClose={onClose} label="Edit tags">
      <h2>Edit tags</h2>
      <form action={formAction} className="stack frm-space">
        <input type="hidden" name="formId" value={formId} />
        <input type="hidden" name="submissionId" value={submissionId} />
        <Field label="Tags">
          <TextArea name="tags" rows={3} defaultValue={tags.join("\n")} />
        </Field>
        <p className="mut">Separate tags with a comma or a new line.</p>
        {state && !state.ok ? (
          <p role="alert" className="notice">
            {state.error}
          </p>
        ) : null}
        <div className="acts">
          <Button type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={pending}>
            Save tags
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
