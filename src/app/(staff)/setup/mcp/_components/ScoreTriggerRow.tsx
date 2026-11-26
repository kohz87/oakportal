"use client";

import { useActionState } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { saveScoreTriggerAction } from "../actions/save-score-trigger-action";
import type { McpActionState } from "../_lib/mcp-action-state";
import type { ScoreTriggerView } from "@/server/score/score-trigger-view";

export interface ScoreTriggerRowProps {
  trigger: ScoreTriggerView;
}

const INITIAL: McpActionState = {};

// One Score trigger: its address, its secret (write-only) and the switch. Saving a changed address asks for the secret again.
export function ScoreTriggerRow({ trigger }: ScoreTriggerRowProps) {
  const [state, formAction, pending] = useActionState(saveScoreTriggerAction, INITIAL);
  const fieldErrors = Object.values(state.fieldErrors ?? {}).flat();
  return (
    <form action={formAction} className="stack" aria-label={trigger.label}>
      <input type="hidden" name="kind" value={trigger.kind} />
      <Field label={trigger.label}>
        <TextInput name="triggerUrl" type="url" required maxLength={500} defaultValue={trigger.triggerUrl} placeholder="https://score.example.com/hooks/…" />
      </Field>
      <Field label="Secret">
        <TextInput name="secret" type="password" autoComplete="off" maxLength={500} placeholder={trigger.configured ? "Saved. Enter it again to change it." : "Paste the secret Score shows"} />
      </Field>
      <label className="row">
        <input type="checkbox" name="enabled" defaultChecked={trigger.enabled} />
        <span className="s">Switched on</span>
      </label>
      <div className="acts">
        <Button type="submit" variant="primary" size="sm" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        {trigger.lastStatus ? <span className="foot-note">Last call: {trigger.lastStatus}</span> : null}
      </div>
      {state.ok ? <span className="s">{state.message}</span> : null}
      {state.error ? <span className="s" role="alert">{state.error}</span> : null}
      {fieldErrors.map((message) => (
        <span key={message} className="s" role="alert">{message}</span>
      ))}
    </form>
  );
}
