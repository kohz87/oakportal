"use client";

import { useActionState } from "react";
import { Button, TextArea } from "@/components/ui";
import { FormError } from "../../../_shared/FormError";
import { continueConversationAction } from "../actions/continue-conversation-action";

// Adds a message to the end of the open conversation.
export function ContinueConversationForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState(continueConversationAction, null);
  return (
    <form action={action} className="spec-form">
      <input type="hidden" name="id" value={id} />
      <TextArea name="message" rows={2} maxLength={20000} required aria-label="Message" placeholder="Continue the conversation…" />
      <FormError state={state} />
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending}>
          Add message
        </Button>
      </div>
    </form>
  );
}
