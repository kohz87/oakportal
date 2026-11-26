"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { doItMyselfAction } from "@/app/(staff)/_home/actions/do-it-myself-action";
import type { ScoreActionState } from "@/lib/score/score-action-state";

export interface HomeManualButtonProps {
  itemKey: string;
  label?: string;
}

const INITIAL: ScoreActionState = {};

// "Do it myself": remembers the choice for this person and this item, so the card shows the plain steps.
export function HomeManualButton({ itemKey, label = "Do it myself" }: HomeManualButtonProps) {
  const [state, formAction, pending] = useActionState(doItMyselfAction, INITIAL);
  return (
    <form action={formAction} className="score-hand">
      <input type="hidden" name="itemKey" value={itemKey} />
      <Button type="submit" variant="ghost" size="sm" disabled={pending}>
        {label}
      </Button>
      {state.error ? <span className="s" role="alert">{state.error}</span> : null}
    </form>
  );
}
