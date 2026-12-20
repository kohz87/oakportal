"use client";

import { ConfirmActionButton } from "@/app/(staff)/_shared/ConfirmActionButton";
import { resolveAiWarningAction } from "../actions/resolve-ai-warning-action";

export interface ResolveAiWarningButtonProps {
  formId: string;
  submissionId: string;
}

// Clears a response's AI warning. Asks first and needs a reason; the reason is kept in the history.
export function ResolveAiWarningButton({ formId, submissionId }: ResolveAiWarningButtonProps) {
  return (
    <ConfirmActionButton
      label="Resolve warning"
      action={resolveAiWarningAction}
      fields={{ formId, submissionId }}
      variant="default"
      title="Resolve this warning?"
      confirmLabel="Resolve warning"
      reasonLabel="Why can this warning be cleared?"
      doneMessage="Warning resolved"
    >
      The warning is cleared and your reason is kept in the history.
    </ConfirmActionButton>
  );
}
