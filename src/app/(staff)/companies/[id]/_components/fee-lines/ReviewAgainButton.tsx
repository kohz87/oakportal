"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "../../../../_shared/action-result";
import { formSummaryText } from "@/app/(staff)/_shared/form-summary-text";
import { setBillingDispositionAction } from "../../actions/set-billing-disposition-action";

export interface ReviewAgainButtonProps {
  companyId: string;
  clientServiceId: string;
}

// Takes a service out of "Billing not required" so its billing is planned again.
export function ReviewAgainButton({ companyId, clientServiceId }: ReviewAgainButtonProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(setBillingDispositionAction, null);
  return (
    <form action={formAction}>
      <input type="hidden" name="companyId" value={companyId} />
      <input type="hidden" name="clientServiceId" value={clientServiceId} />
      <input type="hidden" name="disposition" value="REVIEW_AGAIN" />
      <Button size="sm" type="submit" disabled={pending}>Review again</Button>
      <p className="form-error" role="alert">{formSummaryText(state, [])}</p>
    </form>
  );
}
