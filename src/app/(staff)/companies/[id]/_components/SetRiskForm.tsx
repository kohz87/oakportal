"use client";

import { useActionState } from "react";
import { Button, SelectInput } from "@/components/ui";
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

// Sets the risk rating by hand, in one line (label, select, small button); the change is recorded in the audit history.
export function SetRiskForm({ companyId, riskRating }: SetRiskFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(setCompanyRiskAction, null);
  const errors = formErrors(state);
  return (
    <form action={formAction} className="acts">
      <input type="hidden" name="companyId" value={companyId} />
      <label className="foot-note row-center" htmlFor="risk-rating">
        Risk rating
      </label>
      <SelectInput className="co-select-inline" id="risk-rating" name="riskRating" options={toOptions(RISK_VALUES)} defaultValue={riskRating} />
      <Button type="submit" size="sm" disabled={pending}>
        Set risk rating
      </Button>
      <FieldErrorText errors={errors.riskRating} />
      <FormMessage message={formErrorText(state)} />
    </form>
  );
}
