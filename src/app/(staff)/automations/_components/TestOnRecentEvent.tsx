"use client";

import { useActionState } from "react";
import { Button, Card, Field, SelectInput } from "@/components/ui";
import { formatDate } from "@/lib/time/format";
import type { DryRunResult } from "@/server/automations/dry-run-automation";
import type { RecentResponse } from "@/server/automations/list-recent-responses";
import type { ActionResult } from "../../_shared/action-result";
import { testOnRecentEventAction } from "../actions/test-on-event-action";
import { DryRunResultView } from "./DryRunResultView";

export interface TestOnRecentEventProps {
  automationId: string;
  responses: RecentResponse[];
  canSeeResponses: boolean;
}

// Tests the saved automation on one recent response. The result is shown here; nothing is written and the AI is not called.
export function TestOnRecentEvent({ automationId, responses, canSeeResponses }: TestOnRecentEventProps) {
  const [state, formAction, pending] = useActionState<ActionResult<{ result: DryRunResult }> | null, FormData>(testOnRecentEventAction, null);
  return (
    <Card title="Test on a recent response" subtitle="Tests the saved version. Nothing is written or sent.">
      {!canSeeResponses ? (
        <p className="foot-note">You need permission to see form responses to test on them.</p>
      ) : responses.length === 0 ? (
        <p className="foot-note">No responses yet to test on.</p>
      ) : (
        <form action={formAction} className="stack">
          <input type="hidden" name="automationId" value={automationId} />
          <Field label="Response">
            <SelectInput
              name="submissionId"
              options={responses.map((response) => ({ value: response.id, label: response.label + " · " + formatDate(new Date(response.submittedAt)) }))}
            />
          </Field>
          <div>
            <Button type="submit" disabled={pending}>
              {pending ? "Testing…" : "Test on this response"}
            </Button>
          </div>
        </form>
      )}
      {state && state.ok ? <DryRunResultView result={state.result} /> : null}
      {state && !state.ok ? (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      ) : null}
    </Card>
  );
}
