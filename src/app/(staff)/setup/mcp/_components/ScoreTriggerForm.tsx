"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useEffect } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { saveScoreTriggerAction } from "../actions/save-score-trigger-action";
import type { McpActionState } from "../_lib/mcp-action-state";
import type { ScoreTriggerView } from "@/server/score/score-trigger-view";

export interface ScoreTriggerFormProps {
  trigger: ScoreTriggerView;
  onDone: () => void;
}

const INITIAL: McpActionState = {};

// The address and secret (write-only) of one Score trigger, in the dialog its row opens. A changed address asks for the secret again.
export function ScoreTriggerForm({ trigger, onDone }: ScoreTriggerFormProps) {
  const { state, pending, blocked, formProps } = useKeptForm(saveScoreTriggerAction, INITIAL);
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);
  return (
    <form {...formProps} className="stack" aria-label={trigger.label}>
      <input type="hidden" name="kind" value={trigger.kind} />
      <Field label="Trigger address">
        <TextInput name="triggerUrl" type="url" required maxLength={500} defaultValue={trigger.triggerUrl} placeholder="https://score.example.com/hooks/…" aria-invalid={state.fieldErrors?.triggerUrl ? true : undefined} />
        <FieldMessages name="triggerUrl" messages={state.fieldErrors?.triggerUrl} />
      </Field>
      <Field label="Secret">
        <TextInput name="secret" type="password" autoComplete="off" maxLength={500} placeholder={trigger.configured ? "Saved. Enter it again to change it." : "Paste the secret Score shows"} />
        <FieldMessages name="secret" messages={state.fieldErrors?.secret} />
      </Field>
      <label className="row-center">
        <input type="checkbox" name="enabled" defaultChecked={trigger.enabled} />
        <span className="s">Switched on</span>
      </label>
      {trigger.lastStatus ? <span className="foot-note">Last call: {trigger.lastStatus}</span> : null}
      <FormError state={state} shownKeys={["triggerUrl", "secret"]} />
      <div className="acts">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
