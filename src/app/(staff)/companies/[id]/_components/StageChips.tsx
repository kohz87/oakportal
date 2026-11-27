"use client";

import { useActionState } from "react";
import { Chip, useToast } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { setCompanyStageAction } from "../actions/set-company-stage-action";
import { formErrorText } from "./form-error-text";
import { FormMessage } from "./FormMessage";
import { STAGE_STEPS } from "./stage-steps";

export interface StageChipsProps {
  companyId: string;
  stage: string;
}

// Stage chips. Each chip is a submit button that names its stage, so one click sends one change.
export function StageChips({ companyId, stage }: StageChipsProps) {
  const { toast } = useToast();
  // Confirms the move with a toast; a failure stays under the chips.
  const [state, formAction, pending] = useActionState<ActionState, FormData>(async (previous, formData) => {
    const result = await setCompanyStageAction(previous, formData);
    const moved = STAGE_STEPS.find((step) => step.value === formData.get("stage"));
    if (result.ok && moved) toast("Stage set to " + moved.label);
    return result;
  }, null);
  const current = STAGE_STEPS.findIndex((step) => step.value === stage);
  return (
    <form action={formAction} className="chips" aria-label="Lifecycle stage">
      <input type="hidden" name="companyId" value={companyId} />
      {STAGE_STEPS.map((step, index) => (
        <Chip
          key={step.value}
          type="submit"
          name="stage"
          value={step.value}
          selected={index === current}
          disabled={pending}
          title={"Move to " + step.label}
        >
          {index < current ? "✓ " : ""}
          {step.label}
        </Chip>
      ))}
      <FormMessage message={formErrorText(state)} />
    </form>
  );
}
