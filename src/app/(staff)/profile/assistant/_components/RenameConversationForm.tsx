"use client";

import { useActionState } from "react";
import { Button, TextInput } from "@/components/ui";
import { FormError } from "../../../_shared/FormError";
import { renameConversationAction } from "../actions/rename-conversation-action";

// Renames the open conversation.
export function RenameConversationForm({ id, title }: { id: string; title: string }) {
  const [state, action, pending] = useActionState(renameConversationAction, null);
  return (
    <form action={action} className="acts" noValidate>
      <input type="hidden" name="id" value={id} />
      <TextInput name="title" defaultValue={title} maxLength={120} required aria-label="Title" />
      <Button type="submit" disabled={pending}>
        Rename
      </Button>
      <FormError state={state} />
    </form>
  );
}
