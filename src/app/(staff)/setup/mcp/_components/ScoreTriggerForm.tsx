"use client";

import { useActionState, useEffect } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { saveScoreTriggerAction } from "../actions/save-score-trigger-action";
import type { McpActionState } from "../_lib/mcp-action-state";
import type { ScoreTriggerView } from "@/server/score/score-trigger-view";
import { formSummaryText } from "../../../_shared/form-summary-text";
import { failedFieldKeys } from "../../../_shared/failed-field-keys";

export interface ScoreTriggerFormProps {
  trigger: ScoreTriggerView;
  onDone: () => void;
}

const INITIAL: McpActionState = {};

// The address and secret (write-only) of one Score trigger, in the dialog its row opens. A changed address asks for the secret again.
export function ScoreTriggerForm({ trigger, onDone }: ScoreTriggerFormProps) {
  const [state, formAction, pending] = useActionState(saveScoreTriggerAction, INITIAL);
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);
  const fieldErrors = Object.values(state.fieldErrors ?? {}).flat();
  return (
    <form action={formAction} className="stack" aria-label={trigger.label}>
      <input type="hidden" name="kind" value={trigger.kind} />
      <Field label="Trigger address">
        <TextInput name="triggerUrl" type="url" required maxLength={500} defaultValue={trigger.triggerUrl} placeholder="https://score.example.com/hooks/…" />
      </Field>
      <Field label="Secret">
        <TextInput name="secret" type="password" autoComplete="off" maxLength={500} placeholder={trigger.configured ? "Saved. Enter it again to change it." : "Paste the secret Score shows"} />
      </Field>
      <label className="row-center">
        <input type="checkbox" name="enabled" defaultChecked={trigger.enabled} />
        <span className="s">Switched on</span>
      </label>
      {trigger.lastStatus ? <span className="foot-note">Last call: {trigger.lastStatus}</span> : null}
      {formSummaryText(state, failedFieldKeys(state)) ? <span className="form-error" role="alert">{formSummaryText(state, failedFieldKeys(state))}</span> : null}
      {fieldErrors.map((message) => (
        <span key={message} className="form-error" role="alert">{message}</span>
      ))}
      <div className="acts">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
