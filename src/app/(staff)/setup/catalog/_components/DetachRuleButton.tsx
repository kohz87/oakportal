"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { detachRuleAction } from "../actions/detach-rule-action";

export interface DetachRuleButtonProps {
  variantId: string;
  ruleId: string;
}

export function DetachRuleButton({ variantId, ruleId }: DetachRuleButtonProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(detachRuleAction, null);
  return (
    <form action={formAction} className="svc-inline">
      <input type="hidden" name="variantId" value={variantId} />
      <input type="hidden" name="ruleId" value={ruleId} />
      <Button type="submit" size="sm" disabled={pending}>
        Detach
      </Button>
      {state && !state.ok ? <span className="form-error" role="alert">{state.error}</span> : null}
    </form>
  );
}
