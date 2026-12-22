"use client";

import { useActionState } from "react";
import { Button, Field } from "@/components/ui";
import { CompanyPicker, type CompanyPickerChoice } from "../../_shared/CompanyPicker";
import type { ActionResult } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";
import { chooseCompanyAction } from "../actions/choose-company-action";

export interface ChooseCompanyForStepProps {
  stepRunId: string;
  // The first companies by name; typing searches the rest.
  companies: readonly CompanyPickerChoice[];
}

// The "Choose company" control on a run step that waits for a company. Choosing one puts the step back in the queue; the choice is kept
// in the run and written to the run history.
export function ChooseCompanyForStep({ stepRunId, companies }: ChooseCompanyForStepProps) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(chooseCompanyAction, null);
  // No browser bubble: the server refuses an empty choice with "Choose a company.", shown below.
  return (
    <form action={formAction} className="stack" noValidate>
      <input type="hidden" name="stepRunId" value={stepRunId} />
      <Field label="Company for this step">
        <CompanyPicker name="companyId" aria-label="Company for this step" options={companies} placeholder="Choose a company" required />
      </Field>
      <div>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Saving…" : "Choose company"}
        </Button>
      </div>
      <FormError state={state} />
    </form>
  );
}
