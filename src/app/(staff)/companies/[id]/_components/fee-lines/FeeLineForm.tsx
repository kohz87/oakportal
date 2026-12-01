"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useEffect, useState } from "react";
import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import { parseTieredPricing } from "@/server/billing/tiered/parse-tiered-pricing";
import { FieldMessages } from "../../../../_shared/FieldMessages";
import type { ActionState } from "../../../../_shared/action-result";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { failedFieldKeys } from "@/app/(staff)/_shared/failed-field-keys";
import { createFeeLineAction } from "../../actions/create-fee-line-action";
import { updateFeeLineAction } from "../../actions/update-fee-line-action";
import { FEE_FREQUENCY_OPTIONS, FEE_TIMING_OPTIONS, FEE_TRIGGER_OPTIONS } from "./fee-line-options";
import type { FeeLineListRow } from "./fee-line-types";
import { FeeLineTiers } from "./FeeLineTiers";

export interface FeeLineFormProps {
  companyId: string;
  clientServiceId: string;
  // Present when changing an existing fee line; absent when adding one.
  line?: FeeLineListRow;
  onDone: () => void;
}

// Adds or changes one fee line of a client service. An included fee may carry a zero amount.
export function FeeLineForm({ companyId, clientServiceId, line, onDone }: FeeLineFormProps) {
  const action = line ? updateFeeLineAction : createFeeLineAction;
  const [state, formAction, pending] = useActionState<ActionState, FormData>(action, null);
  useSavedToast(state, "Fee saved");
  const tiers = line ? parseTieredPricing(line.tieredPricing) : null;
  const [tiered, setTiered] = useState(Boolean(tiers));
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  const allErrors = Object.values(errors).flat();
  return (
    <form action={formAction} className="svc-form">
      <input type="hidden" name="companyId" value={companyId} />
      {line ? <input type="hidden" name="id" value={line.id} /> : <input type="hidden" name="clientServiceId" value={clientServiceId} />}
      <input type="hidden" name="displayOrder" value={line?.displayOrder ?? 0} />
      <Field label="Description">
        <TextInput name="description" required maxLength={500} defaultValue={line?.description ?? ""} />
      </Field>
      <div className="svc-two">
        <Field label="Amount (SGD)">
          <TextInput name="amount" inputMode="decimal" required placeholder="220.00, or 0 when included" defaultValue={line?.amount ?? ""} />
        </Field>
        <Field label="Cadence">
          <SelectInput name="billingFrequency" options={FEE_FREQUENCY_OPTIONS} defaultValue={line?.billingFrequency ?? "ANNUALLY"} />
        </Field>
      </div>
      <div className="svc-two">
        <Field label="Timing">
          <SelectInput name="billingTiming" options={FEE_TIMING_OPTIONS} defaultValue={line?.billingTiming ?? "PREPAID"} />
        </Field>
        <Field label="Filing that raises the bill">
          <SelectInput name="postpaidTrigger" options={FEE_TRIGGER_OPTIONS} defaultValue={line?.postpaidTrigger ?? ""} />
        </Field>
      </div>
      <Field label="Billing starts (optional)">
        <TextInput type="date" name="billingStartDate" defaultValue={line?.billingStartDate ?? ""} />
      </Field>
      <label className="svc-check">
        <input type="checkbox" name="isIncluded" defaultChecked={line?.isIncluded ?? false} />
        Included at no charge (a zero amount is intended)
      </label>
      <label className="svc-check">
        <input type="checkbox" name="tiered" checked={tiered} onChange={(event) => setTiered(event.target.checked)} />
        Priced by quantity (postpaid tiers)
      </label>
      {tiered ? <FeeLineTiers tiers={tiers} /> : null}
      <FieldMessages messages={allErrors} />
      <p className="form-error" role="alert">{formSummaryText(state, failedFieldKeys(state))}</p>
      <div className="svc-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>{line ? "Save fee" : "Add fee"}</Button>
      </div>
    </form>
  );
}
