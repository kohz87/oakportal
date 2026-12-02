"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";

import { Button, Field, TextArea } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { waiveDeadlineAction } from "../actions/waive-deadline-action";
import type { ActionState } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";

export function WaiveDeadlineForm({ deadlineId }: { deadlineId: string }) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(waiveDeadlineAction, null);
  const reasonErrors = state && !state.ok ? state.fieldErrors.reason : undefined;
  return (
    <form {...formProps} className="work-form">
      <input type="hidden" name="deadlineId" value={deadlineId} />
      <Field label="Reason">
        <TextArea name="reason" rows={3} required minLength={3} maxLength={500} placeholder="For example the client confirmed the entity is dormant" aria-invalid={reasonErrors ? true : undefined} />
        <FieldMessages name="reason" messages={reasonErrors} />
      </Field>
      <FormError state={state} shownKeys={["reason"]} />
      <div className="acts">
        <Button type="submit" variant="primary" disabled={blocked}>Waive deadline</Button>
      </div>
    </form>
  );
}
