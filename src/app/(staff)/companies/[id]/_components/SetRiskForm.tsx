"use client";

import { useActionState } from "react";
import { Button, SelectInput, MoreMenu } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { actionFailureText } from "../../../_shared/action-failure-text";
import { useToastedAction } from "../../../_shared/use-toasted-action";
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

// The screening card's More menu: sets the risk rating by hand (label, select, small button); the change is recorded in the audit history.
export function SetRiskForm({ companyId, riskRating }: SetRiskFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(useToastedAction(setCompanyRiskAction, actionFailureText), null);
  const errors = formErrors(state);
  return (
    <MoreMenu label="More actions for screening">
      {() => (
        <form action={formAction} className="stack">
          <input type="hidden" name="companyId" value={companyId} />
          <label className="foot-note" htmlFor="risk-rating">
            Risk rating
          </label>
          <SelectInput id="risk-rating" name="riskRating" options={toOptions(RISK_VALUES)} defaultValue={riskRating} />
          <Button type="submit" size="sm" disabled={pending}>
            Set risk rating
          </Button>
          <FieldErrorText name="riskRating" errors={errors.riskRating} />
          <FormMessage message={formErrorText(state, ["riskRating"])} />
        </form>
      )}
    </MoreMenu>
  );
}
