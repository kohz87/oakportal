"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "@/app/(staff)/_shared/action-result";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { useResultUntil } from "@/app/(staff)/_shared/use-result-until";
import { activateAgreementAction } from "../actions/activate-agreement-action";

// stamp: what the agreement says now (draft-stamp.ts); what a press said goes when that changes.
export function ActivateAgreementButton({ agreementId, stamp }: { agreementId: string; stamp: string }) {
  const [result, formAction, pending] = useActionState<ActionState<{ count: number }>, FormData>(activateAgreementAction, null);
  const state = useResultUntil(result, stamp);
  return (
    <form action={formAction}>
      <input type="hidden" name="agreementId" value={agreementId} />
      <Button type="submit" variant="primary" disabled={pending} icon="check">
        {pending ? "Activating…" : "Activate services"}
      </Button>
      {state?.ok ? <p className="foot-note">Activated {state.count} services with their fee lines. A service the company already had keeps its own fees: check them on the company&apos;s Billing tab.</p> : null}
      <FormError state={state} />
    </form>
  );
}
