"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect, useState } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import type { ActionState } from "../../../../_shared/action-result";
import { FormError } from "../../../../_shared/FormError";
import { actionFailureText } from "../../../../_shared/action-failure-text";
import { useToastedAction } from "../../../../_shared/use-toasted-action";
import { renameGeneratedAction } from "../actions/rename-generated-action";
import { titleChanged } from "../_lib/title-changed";

export interface RenameFormProps {
  documentId: string;
  title: string;
  /** Called after a save, and by Cancel. */
  onDone: () => void;
}

// Changes the document's name. Nothing is sent until Save is pressed, and Save stays off until the name really differs.
// The saved PDF and the vault copy keep the name they were made with.
export function RenameForm({ documentId, title, onDone }: RenameFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(useToastedAction(renameGeneratedAction, actionFailureText), null);
  useSavedToast(state, "Document renamed");
  const [typed, setTyped] = useState(title);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="documentId" value={documentId} />
      <Field label="Name">
        <TextInput name="title" value={typed} onChange={(event) => setTyped(event.target.value)} required maxLength={300} />
      </Field>
      <FormError state={state} />
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending || !titleChanged(title, typed)}>
          Save
        </Button>
        <Button onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}
