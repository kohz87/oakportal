"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useEffect } from "react";
import { Button, Field, TextArea } from "@/components/ui";
import { FieldMessages } from "../../../../_shared/FieldMessages";
import type { ActionState } from "../../../../_shared/action-result";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { removeFeeLineAction } from "../../actions/remove-fee-line-action";

export interface RemoveFeeLineFormProps {
  companyId: string;
  lineId: string;
  onDone: () => void;
}

// Removes a fee line with a reason. Its open occurrences are cancelled; billed and waived ones stay.
export function RemoveFeeLineForm({ companyId, lineId, onDone }: RemoveFeeLineFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(removeFeeLineAction, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="svc-form">
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="id" value={lineId} />
      <Field label="Reason">
        <TextArea name="reason" required rows={2} maxLength={1000} placeholder="For example: client no longer needs this filing" />
        <FieldMessages name="reason" messages={errors.reason} />
      </Field>
      <p className="form-error" role="alert">{formSummaryText(state, ["reason"])}</p>
      <div className="svc-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="danger" disabled={blocked}>Remove fee</Button>
      </div>
    </form>
  );
}
