"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { handToScoreAction } from "@/app/(staff)/_score/actions/hand-to-score-action";
import type { ScoreActionState } from "@/lib/score/score-action-state";

export interface HandToScoreButtonProps {
  kind: "HAND_COMPANY" | "OVERDUE_DEADLINES" | "DECLINED_ENVELOPE" | "INTAKE_ITEM" | "PIPELINE_STEP" | "VAULT_DOCUMENT";
  resource: string;
  resourceId: string | null;
  label?: string;
}

const INITIAL: ScoreActionState = {};

// Sends one record to Score. Shows the job id once Score has started it, or the reason it did not.
export function HandToScoreButton({ kind, resource, resourceId, label = "Hand to Score" }: HandToScoreButtonProps) {
  const [state, formAction, pending] = useActionState(handToScoreAction, INITIAL);
  return (
    <form action={formAction} className="score-hand">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="resource" value={resource} />
      <input type="hidden" name="resourceId" value={resourceId ?? ""} />
      <Button type="submit" variant="default" size="sm" disabled={pending}>
        {pending ? "Sending…" : label}
      </Button>
      {state.ok && state.jobId ? <span className="s">Sent to Score — job {state.jobId}</span> : null}
      {state.ok && !state.jobId && state.queueId ? <span className="s">Queued in Score — {state.queueId}</span> : null}
      {state.ok && !state.jobId && !state.queueId ? <span className="s">Sent to Score</span> : null}
      {state.error ? <span className="s" role="alert">{state.error}</span> : null}
    </form>
  );
}
