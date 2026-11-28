"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { actionFailureText } from "../../../_shared/action-failure-text";
import { useToastedAction } from "../../../_shared/use-toasted-action";
import { removeFinancialPeriodAction } from "../actions/remove-financial-period-action";

export interface RemovePeriodButtonProps {
  companyId: string;
  periodId: string;
}

// Removes a saved period so it follows the company's year end again; filed deadlines are never touched.
export function RemovePeriodButton({ companyId, periodId }: RemovePeriodButtonProps) {
  const [, formAction, pending] = useActionState<ActionState, FormData>(useToastedAction(removeFinancialPeriodAction, actionFailureText), null);
  return (
    <form action={formAction}>
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="periodId" value={periodId} />
      <Button type="submit" size="sm" variant="ghost" disabled={pending}>
        Remove
      </Button>
    </form>
  );
}
