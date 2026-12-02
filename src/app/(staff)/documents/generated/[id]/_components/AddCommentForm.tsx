"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button, TextArea } from "@/components/ui";
import type { ActionState } from "../../../../_shared/action-result";
import { FormError } from "../../../../_shared/FormError";
import { addDocumentCommentAction } from "../actions/add-document-comment-action";

// Adds an open comment. The form clears itself after a comment is saved.
export function AddCommentForm({ documentId }: { documentId: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(addDocumentCommentAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);
  return (
    <form ref={formRef} action={formAction} className="stack" noValidate>
      <input type="hidden" name="documentId" value={documentId} />
      <TextArea name="content" rows={2} maxLength={1000} required placeholder="Write a comment for the team" aria-label="Comment" />
      <div className="acts">
        <Button type="submit" disabled={pending}>
          Add comment
        </Button>
      </div>
      <FormError state={state} />
    </form>
  );
}

