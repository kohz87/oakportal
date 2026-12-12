"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { Button, Field, TextArea } from "@/components/ui";
import { closeDeadlineAction } from "../actions/close-deadline-action";
import type { ActionState } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";

export function CloseDeadlineForm({ deadlineId, submitLabel = "Save as filed" }: { deadlineId: string; submitLabel?: string }) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(closeDeadlineAction, null);
  return (
    <form {...formProps} className="work-form">
      <input type="hidden" name="deadlineId" value={deadlineId} />
      <Field label="Proof note">
        <TextArea name="proofNote" rows={3} maxLength={2000} placeholder="For example the BizFile receipt number" />
      </Field>
      <Field label="Or upload the proof">
        <input className="input" type="file" name="proof" accept=".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.csv,.docx,.xlsx,.eml" />
      </Field>
      <FormError state={state} />
      <div className="acts">
        <Button type="submit" variant="primary" disabled={blocked}>{submitLabel}</Button>
      </div>
    </form>
  );
}
