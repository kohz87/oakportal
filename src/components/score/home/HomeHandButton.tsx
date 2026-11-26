"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { handStartHereAction } from "@/app/(staff)/_home/actions/hand-start-here-action";
import type { ScoreActionState } from "@/lib/score/score-action-state";

export interface HomeHandButtonProps {
  kind: string;
  resource: string;
  resourceId: string | null;
}

const INITIAL: ScoreActionState = {};

// "Let Score prepare it": hands this Start here item to Score. Shows the reason when Score refuses.
export function HomeHandButton({ kind, resource, resourceId }: HomeHandButtonProps) {
  const [state, formAction, pending] = useActionState(handStartHereAction, INITIAL);
  return (
    <form action={formAction} className="score-hand">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="resource" value={resource} />
      <input type="hidden" name="resourceId" value={resourceId ?? ""} />
      <Button type="submit" variant="primary" size="sm" disabled={pending}>
        {pending ? "Sending…" : "Let Score prepare it"}
      </Button>
      {state.error ? <span className="s" role="alert">{state.error}</span> : null}
    </form>
  );
}
