"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { ConfirmDialog, Field, TextArea } from "@/components/ui";
import type { DeleteBlocker } from "@/server/generation/load-delete-blockers";
import { deleteGeneratedAction } from "../actions/delete-generated-action";
import type { ActionState } from "../../../../_shared/action-result";

export interface DeleteDocumentDialogProps {
  open: boolean;
  onClose: () => void;
  documentId: string;
  title: string;
  blocker: DeleteBlocker | null;
}

const MIN_REASON = 3;

// Asks before a generated document goes to the recycle bin, with a reason. When an envelope, agreement or task uses it, the dialog says why and
// offers no Delete: it links that record so the person can deal with it there.
export function DeleteDocumentDialog({ open, onClose, documentId, title, blocker }: DeleteDocumentDialogProps) {
  const [reason, setReason] = useState("");
  const [state, formAction, pending] = useActionState<ActionState, FormData>(deleteGeneratedAction, null);
  const [, startTransition] = useTransition();
  if (blocker) {
    return (
      <ConfirmDialog
        open={open}
        title={'"' + title + '" can\'t be deleted'}
        confirmLabel="Delete"
        confirmHidden
        cancelLabel="Close"
        onConfirm={() => undefined}
        onCancel={onClose}
      >
        <p>{blocker.reason}</p>
        {blocker.link ? <Link href={blocker.link.href}>{blocker.link.label}</Link> : null}
      </ConfirmDialog>
    );
  }
  const confirm = () => {
    const data = new FormData();
    data.set("documentId", documentId);
    data.set("reason", reason.trim());
    startTransition(() => formAction(data));
  };
  return (
    <ConfirmDialog
      open={open}
      title={'Delete "' + title + '"?'}
      confirmLabel="Delete"
      danger
      pending={pending}
      error={state && !state.ok ? state.error : null}
      confirmDisabled={reason.trim().length < MIN_REASON}
      onConfirm={confirm}
      onCancel={onClose}
    >
      <p>It moves to the recycle bin, where an administrator can restore it. Copies already filed in the company vault or SharePoint stay.</p>
      <Field label="Reason for deleting">
        <TextArea rows={2} value={reason} onChange={(event) => setReason(event.target.value)} maxLength={300} />
      </Field>
      <p className="foot-note">The reason needs at least {MIN_REASON} characters.</p>
    </ConfirmDialog>
  );
}
