"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { actionFailureText } from "../../../_shared/action-failure-text";
import { useToastedAction } from "../../../_shared/use-toasted-action";
import { confirmFinancialPeriodAction } from "../actions/confirm-financial-period-action";

export interface ConfirmPeriodRowButtonProps {
  companyId: string;
  start: string;
  end: string;
}

// One click confirms the period as it is shown (same dates), so its deadlines stop being flagged for a check.
export function ConfirmPeriodRowButton({ companyId, start, end }: ConfirmPeriodRowButtonProps) {
  const [, formAction, pending] = useActionState<ActionState, FormData>(useToastedAction(confirmFinancialPeriodAction, actionFailureText), null);
  return (
    <form action={formAction}>
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="periodStart" value={start} />
      <input type="hidden" name="periodEnd" value={end} />
      <Button type="submit" size="sm" disabled={pending}>
        Confirm
      </Button>
    </form>
  );
}
