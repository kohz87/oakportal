"use client";

import { useActionState } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import type { ActionState } from "../../../../_shared/action-result";
import { FormError } from "../../../../_shared/FormError";
import { actionFailureText } from "../../../../_shared/action-failure-text";
import { useToastedAction } from "../../../../_shared/use-toasted-action";
import { renameGeneratedAction } from "../actions/rename-generated-action";

// Changes the document's name. The saved PDF and the vault copy keep the name they were made with.
export function RenameForm({ documentId, title }: { documentId: string; title: string }) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(useToastedAction(renameGeneratedAction, actionFailureText), null);
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="documentId" value={documentId} />
      <Field label="Name">
        <TextInput name="title" defaultValue={title} required maxLength={300} />
      </Field>
      <Button type="submit" disabled={pending}>
        Rename
      </Button>
      <FormError state={state} />
    </form>
  );
}
