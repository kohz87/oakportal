"use client";

import { useActionState } from "react";
import { Button, Field, TextArea, TextInput } from "@/components/ui";
import { FormError } from "../../../_shared/FormError";
import { saveConversationAction } from "../actions/save-conversation-action";

// Saves a new conversation as your own: a title and the first message.
export function NewConversationForm() {
  const [state, action, pending] = useActionState(saveConversationAction, null);
  return (
    <form action={action} className="spec-form">
      <Field label="Title">
        <TextInput name="title" maxLength={120} required />
      </Field>
      <Field label="First message">
        <TextArea name="message" rows={3} maxLength={20000} required />
      </Field>
      <FormError state={state} />
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending}>
          Save conversation
        </Button>
      </div>
    </form>
  );
}
