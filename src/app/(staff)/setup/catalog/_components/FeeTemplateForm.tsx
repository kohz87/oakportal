"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useEffect, useState } from "react";
import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import { FormError } from "@/app/(staff)/_shared/FormError";
import type { FeeTemplateRow } from "@/server/billing/fee-templates/list-fee-templates";
import { BILLING_FREQUENCY_LABELS, POSTPAID_TRIGGER_LABELS, POSTPAID_TRIGGERS } from "@/server/billing/billing-constants";
import { parseTieredPricing } from "@/server/billing/tiered/parse-tiered-pricing";
import { TIERED_PRICING_MODE_LABELS } from "@/server/billing/tiered/tiered-pricing-types";
import { FieldMessages } from "../../../_shared/FieldMessages";
import type { ActionState } from "../../../_shared/action-result";
import { saveFeeTemplateAction } from "../actions/save-fee-template-action";

export interface FeeTemplateFormProps {
  variantId: string;
  template?: FeeTemplateRow;
  onDone: () => void;
}

const FREQUENCY_OPTIONS = (["MONTHLY", "QUARTERLY", "SEMI_ANNUALLY", "ANNUALLY", "ONE_TIME"] as const).map((value) => ({
  value,
  label: BILLING_FREQUENCY_LABELS[value],
}));
const TIMING_OPTIONS = [
  { value: "PREPAID", label: "In advance (prepaid, on the schedule)" },
  { value: "POSTPAID", label: "On completion (postpaid, on a filing)" },
];
const TRIGGER_OPTIONS = [{ value: "", label: "No filing trigger" }, ...POSTPAID_TRIGGERS.map((value) => ({ value, label: POSTPAID_TRIGGER_LABELS[value] }))];
const MODE_OPTIONS = Object.entries(TIERED_PRICING_MODE_LABELS).map(([value, label]) => ({ value, label }));
const TIER_ROWS = 5;

// Add or change one default fee on a variant. Errors stay on the form. Tiers are optional for postpaid fees.
export function FeeTemplateForm({ variantId, template, onDone }: FeeTemplateFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(saveFeeTemplateAction, null);
  useSavedToast(state, "Default fees saved");
  const tiers = template ? parseTieredPricing(template.tieredPricing) : null;
  const [tiered, setTiered] = useState(Boolean(tiers));
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="svc-form">
      {template ? <input type="hidden" name="templateId" value={template.id} /> : null}
      <input type="hidden" name="variantId" value={variantId} />
      <Field label="Description">
        <TextInput name="description" required maxLength={500} defaultValue={template?.description ?? ""} aria-invalid={errors.description ? true : undefined} />
        <FieldMessages name="description" messages={errors.description} />
      </Field>
      <div className="svc-two">
        <Field label="Amount (SGD)">
          <TextInput name="defaultAmount" inputMode="decimal" placeholder="220.00, or blank if set per engagement" defaultValue={template?.defaultAmount ?? ""} aria-invalid={errors.defaultAmount ? true : undefined} />
          <FieldMessages name="defaultAmount" messages={errors.defaultAmount} />
        </Field>
        <Field label="Cadence">
          <SelectInput name="billingFrequency" options={FREQUENCY_OPTIONS} defaultValue={template?.billingFrequency ?? "ANNUALLY"} />
          <FieldMessages name="billingFrequency" messages={errors.billingFrequency} />
        </Field>
      </div>
      <div className="svc-two">
        <Field label="Timing">
          <SelectInput name="billingTiming" options={TIMING_OPTIONS} defaultValue={template?.billingTiming ?? "PREPAID"} />
          <FieldMessages name="billingTiming" messages={errors.billingTiming} />
        </Field>
        <Field label="Filing that raises the bill">
          <SelectInput name="postpaidTrigger" options={TRIGGER_OPTIONS} defaultValue={template?.postpaidTrigger ?? ""} />
          <FieldMessages name="postpaidTrigger" messages={errors.postpaidTrigger} />
        </Field>
      </div>
      <label className="svc-check">
        <input type="checkbox" name="tiered" checked={tiered} onChange={(event) => setTiered(event.target.checked)} />
        Priced by quantity (postpaid tiers)
      </label>
      {tiered ? (
        <fieldset className="svc-form fieldset-plain">
          <legend className="foot-note">Tiers</legend>
          <div className="svc-two">
            <Field label="Pricing">
              <SelectInput name="tierMode" options={MODE_OPTIONS} defaultValue={tiers?.mode ?? "VOLUME"} />
            </Field>
            <Field label="What is counted">
              <TextInput name="unitLabel" maxLength={100} placeholder="transaction" defaultValue={tiers?.unitLabel ?? ""} />
            </Field>
          </div>
          {Array.from({ length: TIER_ROWS }, (_, index) => {
            const tier = tiers?.tiers[index];
            return (
              <div className="svc-two" key={index}>
                <Field label={"Up to (tier " + (index + 1) + ")"}>
                  <TextInput name={"tier" + index + "UpTo"} inputMode="decimal" placeholder="blank for no limit" defaultValue={tier?.upTo ?? ""} />
                </Field>
                <Field label="Flat fee and per unit">
                  <span className="svc-two">
                    <TextInput name={"tier" + index + "Flat"} inputMode="decimal" placeholder="0" aria-label="Flat fee" defaultValue={tier?.flatAmount ?? ""} />
                    <TextInput name={"tier" + index + "Unit"} inputMode="decimal" placeholder="0" aria-label="Per unit" defaultValue={tier?.unitAmount ?? ""} />
                  </span>
                </Field>
              </div>
            );
          })}
        </fieldset>
      ) : null}
      <FormError state={state} shownKeys={["description", "defaultAmount", "billingFrequency", "billingTiming", "postpaidTrigger"]} />
      <div className="acts">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>{template ? "Save default fee" : "Add default fee"}</Button>
      </div>
    </form>
  );
}
