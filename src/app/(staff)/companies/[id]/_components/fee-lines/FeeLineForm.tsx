"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useEffect, useState } from "react";
import { Button, DateInput, Field, SelectInput, TextInput } from "@/components/ui";
import { parseTieredPricing } from "@/server/billing/tiered/parse-tiered-pricing";
import { FieldMessages } from "../../../../_shared/FieldMessages";
import type { ActionState } from "../../../../_shared/action-result";
import { FormError } from "../../../../_shared/FormError";
import { createFeeLineAction } from "../../actions/create-fee-line-action";
import { updateFeeLineAction } from "../../actions/update-fee-line-action";
import { FEE_FREQUENCY_OPTIONS, FEE_TIMING_OPTIONS, FEE_TRIGGER_OPTIONS } from "./fee-line-options";
import type { FeeLineListRow } from "./fee-line-types";
import { FeeLineTiers } from "./FeeLineTiers";

const FEE_LINE_SHOWN_KEYS = ["description", "amount", "billingFrequency", "billingTiming", "postpaidTrigger", "billingStartDate"];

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
  const { state, blocked, formProps } = useKeptForm<ActionState>(action, null);
  useSavedToast(state, "Fee saved");
  const tiers = line ? parseTieredPricing(line.tieredPricing) : null;
  const [tiered, setTiered] = useState(Boolean(tiers));
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="svc-form">
      <input type="hidden" name="companyId" value={companyId} />
      {line ? <input type="hidden" name="id" value={line.id} /> : <input type="hidden" name="clientServiceId" value={clientServiceId} />}
      <input type="hidden" name="displayOrder" value={line?.displayOrder ?? 0} />
      <Field label="Description">
        <TextInput name="description" required maxLength={500} defaultValue={line?.description ?? ""} aria-invalid={errors.description ? true : undefined} />
        <FieldMessages name="description" messages={errors.description} />
      </Field>
      <div className="svc-two">
        <Field label="Amount (SGD)">
          <TextInput name="amount" inputMode="decimal" required placeholder="220.00, or 0 when included" defaultValue={line?.amount ?? ""} aria-invalid={errors.amount ? true : undefined} />
          <FieldMessages name="amount" messages={errors.amount} />
        </Field>
        <Field label="Cadence">
          <SelectInput name="billingFrequency" options={FEE_FREQUENCY_OPTIONS} defaultValue={line?.billingFrequency ?? "ANNUALLY"} />
          <FieldMessages name="billingFrequency" messages={errors.billingFrequency} />
        </Field>
      </div>
      <div className="svc-two">
        <Field label="Timing">
          <SelectInput name="billingTiming" options={FEE_TIMING_OPTIONS} defaultValue={line?.billingTiming ?? "PREPAID"} />
          <FieldMessages name="billingTiming" messages={errors.billingTiming} />
        </Field>
        <Field label="Filing that raises the bill">
          <SelectInput name="postpaidTrigger" options={FEE_TRIGGER_OPTIONS} defaultValue={line?.postpaidTrigger ?? ""} />
          <FieldMessages name="postpaidTrigger" messages={errors.postpaidTrigger} />
        </Field>
      </div>
      <Field label="Billing starts (optional)">
        <DateInput name="billingStartDate" defaultValue={line?.billingStartDate ?? ""} />
        <FieldMessages name="billingStartDate" messages={errors.billingStartDate} />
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
      <FormError state={state} shownKeys={FEE_LINE_SHOWN_KEYS} />
      <div className="svc-actions">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>{line ? "Save fee" : "Add fee"}</Button>
      </div>
    </form>
  );
}
