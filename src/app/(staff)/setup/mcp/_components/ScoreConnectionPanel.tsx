"use client";

import { useActionState } from "react";
import { Button, Field, Pill, TextInput } from "@/components/ui";
import { connectScoreAction } from "../actions/connect-score-action";
import type { McpActionState } from "../_lib/mcp-action-state";
import { scoreStatusText } from "../_lib/score-status-text";
import { TokenReveal } from "./TokenReveal";
import { formSummaryText } from "../../../_shared/form-summary-text";
import { failedFieldKeys } from "../../../_shared/failed-field-keys";

export interface ScoreConnectionPanelProps {
  connected: boolean;
  baseUrl: string | null;
  connectedAt: Date | null;
  tokenPrefix: string | null;
  /** Closes the dialog the panel sits in; the buttons row ends with it. */
  onClose?: () => void;
}

const INITIAL: McpActionState = {};

// Score's status and the connect or disconnect control. The connect form keeps the token it was given, so the
// token stays on screen after the page refreshes to show Score as connected.
export function ScoreConnectionPanel({ connected, baseUrl, connectedAt, tokenPrefix, onClose }: ScoreConnectionPanelProps) {
  const [state, formAction, pending] = useActionState(connectScoreAction, INITIAL);
  const messages = Object.values(state.fieldErrors ?? {}).flat();
  return (
    <div className="stack">
      <div className="row">
        <Pill tone={connected ? "green" : "grey"}>{connected ? "Connected" : "Not connected"}</Pill>
      </div>
      <span className="s">{scoreStatusText(connected, connectedAt, baseUrl)}</span>
      {connected ? (
        <>
          {tokenPrefix ? <span className="foot-note">Token {tokenPrefix}••••• lists the tools that are on.</span> : null}
        </>
      ) : (
        <form action={formAction} className="stack">
          <Field label="Score address">
            <TextInput name="baseUrl" type="url" required maxLength={300} placeholder="https://score.example.com" />
          </Field>
          {formSummaryText(state, failedFieldKeys(state)) ? <p role="alert" className="notice">{formSummaryText(state, failedFieldKeys(state))}</p> : null}
          {messages.map((message, index) => (
            <p key={index} role="alert" className="notice">{message}</p>
          ))}
          <div className="acts dlg-foot">
            {onClose ? <Button onClick={onClose}>Cancel</Button> : null}
            <Button type="submit" variant="primary" icon="plug" disabled={pending}>
              Connect Score
            </Button>
          </div>
        </form>
      )}
      {connected && state.revealed ? <TokenReveal token={state.revealed.token} message="Score is connected." onClose={onClose} /> : null}
      {connected && onClose && !state.revealed ? (
        <div className="acts">
          <Button onClick={onClose}>Close</Button>
        </div>
      ) : null}
    </div>
  );
}
