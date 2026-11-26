"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "../../../../_shared/action-result";
import { FormError } from "../../../../_shared/FormError";
import { setDocumentCommentStatusAction } from "../actions/set-document-comment-status-action";

// Resolves an open comment, or reopens a resolved one.
export function ResolveCommentForm({
  documentId,
  commentId,
  resolved,
}: {
  documentId: string;
  commentId: string;
  resolved: boolean;
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(setDocumentCommentStatusAction, null);
  return (
    <form action={formAction} className="acts">
      <input type="hidden" name="documentId" value={documentId} />
      <input type="hidden" name="commentId" value={commentId} />
      <input type="hidden" name="status" value={resolved ? "OPEN" : "RESOLVED"} />
      <Button type="submit" size="sm" disabled={pending}>
        {resolved ? "Reopen" : "Resolve"}
      </Button>
      <FormError state={state} />
    </form>
  );
}

