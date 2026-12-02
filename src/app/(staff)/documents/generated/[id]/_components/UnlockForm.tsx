"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";

import { Button, Field, TextArea } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import type { ActionState } from "../../../../_shared/action-result";
import { FormError } from "../../../../_shared/FormError";
import { unlockGeneratedAction } from "../actions/unlock-generated-action";

// Puts a finalised document back to draft. The reason is required.
export function UnlockForm({ documentId, onCancel }: { documentId: string; onCancel?: () => void }) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(unlockGeneratedAction, null);
  const reasonErrors = state && !state.ok ? state.fieldErrors.reason : undefined;
  return (
    <form {...formProps} className="stack">
      <input type="hidden" name="documentId" value={documentId} />
      <Field label="Reason for unlocking">
        <TextArea name="reason" rows={2} required minLength={3} placeholder="For example: client changed the fee" aria-invalid={reasonErrors ? true : undefined} />
        <FieldMessages name="reason" messages={reasonErrors} />
      </Field>
      <div className="acts">
        <Button type="submit" variant="primary" disabled={blocked}>
          Unlock
        </Button>
        {onCancel ? <Button onClick={onCancel}>Keep it locked</Button> : null}
      </div>
      <FormError state={state} shownKeys={["reason"]} />
    </form>
  );
}

