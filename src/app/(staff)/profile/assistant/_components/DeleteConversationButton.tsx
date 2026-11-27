"use client";

import { FormActionButton } from "../../../_shared/FormActionButton";
import { deleteConversationAction } from "../actions/delete-conversation-action";

// Deletes one saved conversation (only the owner sees the button).
export function DeleteConversationButton({ id }: { id: string }) {
  return <FormActionButton label="Delete" variant="danger" action={deleteConversationAction} fields={{ id }} />;
}
