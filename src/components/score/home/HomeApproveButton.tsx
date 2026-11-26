"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { approveStartHereAction } from "@/app/(staff)/_home/actions/approve-start-here-action";
import type { ScoreActionState } from "@/lib/score/score-action-state";

const INITIAL: ScoreActionState = {};

// "Approve and send": approves Score's draft through the intake approval. Shows the reason when it is refused.
export function HomeApproveButton({ proposalId }: { proposalId: string }) {
  const [state, formAction, pending] = useActionState(approveStartHereAction, INITIAL);
  return (
    <form action={formAction} className="score-hand">
      <input type="hidden" name="proposalId" value={proposalId} />
      <Button type="submit" variant="primary" size="sm" disabled={pending}>
        {pending ? "Sending…" : "Approve and send"}
      </Button>
      {state.error ? <span className="s" role="alert">{state.error}</span> : null}
    </form>
  );
}
