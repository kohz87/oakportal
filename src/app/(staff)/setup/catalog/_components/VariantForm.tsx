"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useEffect } from "react";
import { Button, Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { saveVariantAction } from "../actions/save-variant-action";
import { cadenceLabel } from "../_lib/cadence-label";
import { MONITORING_PROFILE_VALUES, SERVICE_CADENCE_VALUES } from "../_lib/option-lists";
import { monitoringLabel } from "../_lib/monitoring-label";
import { FieldMessages } from "../../../_shared/FieldMessages";

export interface VariantEditValues {
  id: string;
  code: string;
  name: string;
  description: string | null;
  serviceCadence: string;
  customCadenceLabel: string | null;
  displayOrder: number;
  monitoringProfiles: string[];
  sowPartialId: string | null;
}

export interface VariantFormProps {
  familyId: string;
  variant?: VariantEditValues;
  /** Partials an agreement can pin as this service's scope of work; the field shows only when given. */
  scopeOptions?: { value: string; label: string }[];
  onDone: () => void;
}

const CADENCE_OPTIONS = SERVICE_CADENCE_VALUES.map((value) => ({ value, label: cadenceLabel(value, null) }));

// Create or edit a service variant. Errors stay on the form.
export function VariantForm({ familyId, variant, scopeOptions, onDone }: VariantFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState>(saveVariantAction, null);
  useSavedToast(state, "Variant saved");
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="svc-form">
      {variant ? <input type="hidden" name="variantId" value={variant.id} /> : <input type="hidden" name="familyId" value={familyId} />}
      <div className="svc-two">
        <Field label="Code">
          <TextInput name="code" required maxLength={100} autoComplete="off" defaultValue={variant?.code ?? ""} aria-invalid={errors.code ? true : undefined} />
          <FieldMessages name="code" messages={errors.code} />
        </Field>
        <Field label="Name">
          <TextInput name="name" required maxLength={200} defaultValue={variant?.name ?? ""} aria-invalid={errors.name ? true : undefined} />
          <FieldMessages name="name" messages={errors.name} />
        </Field>
      </div>
      <Field label="Description">
        <TextArea name="description" rows={2} defaultValue={variant?.description ?? ""} />
        <FieldMessages name="description" messages={errors.description} />
      </Field>
      <div className="svc-two">
        <Field label="Cadence">
          <SelectInput name="serviceCadence" options={CADENCE_OPTIONS} defaultValue={variant?.serviceCadence ?? "ANNUALLY"} />
          <FieldMessages name="serviceCadence" messages={errors.serviceCadence} />
        </Field>
        <Field label="Custom cadence label">
          <TextInput name="customCadenceLabel" maxLength={100} defaultValue={variant?.customCadenceLabel ?? ""} />
          <FieldMessages name="customCadenceLabel" messages={errors.customCadenceLabel} />
        </Field>
        <Field label="Display order">
          <TextInput type="number" name="displayOrder" min={0} defaultValue={variant?.displayOrder ?? 0} />
          <FieldMessages name="displayOrder" messages={errors.displayOrder} />
        </Field>
      </div>
      {scopeOptions ? (
        <Field label="Scope of work (wording used in agreements)">
          <SelectInput name="sowPartialId" options={[{ value: "", label: "None yet" }, ...scopeOptions]} defaultValue={variant?.sowPartialId ?? ""} />
          <FieldMessages name="sowPartialId" messages={errors.sowPartialId} />
        </Field>
      ) : null}
      <fieldset className="fs fs-checks">
        <legend>Monitoring</legend>
        {MONITORING_PROFILE_VALUES.map((profile) => (
          <label key={profile} className="svc-check">
            <input type="checkbox" name="monitoringProfiles" value={profile} defaultChecked={variant?.monitoringProfiles.includes(profile)} />
            {monitoringLabel(profile)}
          </label>
        ))}
        <FieldMessages name="monitoringProfiles" messages={errors.monitoringProfiles} />
      </fieldset>
      <p className="form-error" role="alert">{formSummaryText(state, ["code", "name", "description", "serviceCadence", "customCadenceLabel", "displayOrder", "sowPartialId", "monitoringProfiles"])}</p>
      <div className="acts">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          {variant ? "Save variant" : "Add variant"}
        </Button>
      </div>
    </form>
  );
}
