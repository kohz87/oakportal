"use client";

import { useActionState } from "react";
import { Button, Field, SelectInput } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { setCompanyRiskAction } from "../actions/set-company-risk-action";
import { formErrorText } from "./form-error-text";
import { formErrors } from "./form-errors";
import { FieldErrorText } from "./FieldErrorText";
import { FormMessage } from "./FormMessage";
import { RISK_VALUES } from "./option-lists";
import { toOptions } from "./to-options";

export interface SetRiskFormProps {
  companyId: string;
  riskRating: string;
}

export function SetRiskForm({ companyId, riskRating }: SetRiskFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(setCompanyRiskAction, null);
  const errors = formErrors(state);
  return (
    <form action={formAction} className="co-form">
      <input type="hidden" name="companyId" value={companyId} />
      <Field label="Risk rating">
        <SelectInput name="riskRating" options={toOptions(RISK_VALUES)} defaultValue={riskRating} />
      </Field>
      <FieldErrorText errors={errors.riskRating} />
      <div className="co-actions">
        <Button type="submit" variant="primary" disabled={pending}>
          Set risk
        </Button>
      </div>
      <FormMessage message={formErrorText(state)} />
    </form>
  );
}
