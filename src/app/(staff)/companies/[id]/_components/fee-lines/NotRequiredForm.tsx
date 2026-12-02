"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useEffect } from "react";
import { Button, Field, TextArea } from "@/components/ui";
import { FieldMessages } from "../../../../_shared/FieldMessages";
import type { ActionState } from "../../../../_shared/action-result";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { setBillingDispositionAction } from "../../actions/set-billing-disposition-action";

export interface NotRequiredFormProps {
  companyId: string;
  clientServiceId: string;
  onDone: () => void;
}

// Marks a service as billing not required, with a reason. Its open postpaid rows not yet earned are cancelled.
export function NotRequiredForm({ companyId, clientServiceId, onDone }: NotRequiredFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(setBillingDispositionAction, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="svc-form">
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="clientServiceId" value={clientServiceId} />
      <input type="hidden" name="disposition" value="NOT_REQUIRED" />
      <Field label="Reason">
        <TextArea name="reason" required rows={2} maxLength={1000} placeholder="For example: pro bono, or covered by another fee" />
        <FieldMessages name="reason" messages={errors.reason} />
      </Field>
      <p className="form-error" role="alert">{formSummaryText(state, ["reason"])}</p>
      <div className="svc-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>Mark as not required</Button>
      </div>
    </form>
  );
}
