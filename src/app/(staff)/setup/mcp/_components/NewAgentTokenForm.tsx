"use client";

import { useActionState } from "react";
import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import { createAgentTokenAction } from "../actions/create-agent-token-action";
import type { McpActionState } from "../_lib/mcp-action-state";
import { TokenReveal } from "./TokenReveal";
import { formSummaryText } from "../../../_shared/form-summary-text";
import { failedFieldKeys } from "../../../_shared/failed-field-keys";

export interface ToolOption {
  name: string;
  title: string;
}

const INITIAL: McpActionState = {};
const EXPIRY_OPTIONS = [
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "365", label: "1 year" },
  { value: "none", label: "No expiry" },
];

// Makes an agent token. The token is shown once after it is made; the form is replaced by it until the dialog closes.
export function NewAgentTokenForm({ tools, onClose }: { tools: readonly ToolOption[]; onClose: () => void }) {
  const [state, formAction, pending] = useActionState(createAgentTokenAction, INITIAL);
  if (state.revealed) {
    return <TokenReveal token={state.revealed.token} message={"Token made for " + state.revealed.label + "."} onClose={onClose} />;
  }
  const messages = Object.values(state.fieldErrors ?? {}).flat();
  return (
    <form action={formAction} className="stack">
      <Field label="Agent name">
        <TextInput name="name" required maxLength={80} placeholder="For example Claude Desktop" />
      </Field>
      <Field label="Token expires">
        <SelectInput name="expiresInDays" defaultValue="90" options={EXPIRY_OPTIONS} />
      </Field>
      <fieldset className="fs fs-checks">
        <legend>Tools this agent may use</legend>
        {tools.map((tool) => (
          <label key={tool.name} className="row-center">
            <input type="checkbox" name="scope" value={tool.name} defaultChecked />
            <code>{tool.name}</code>
          </label>
        ))}
      </fieldset>
      {formSummaryText(state, failedFieldKeys(state)) ? <p role="alert" className="notice">{formSummaryText(state, failedFieldKeys(state))}</p> : null}
      {messages.map((message, index) => (
        <p key={index} role="alert" className="notice">{message}</p>
      ))}
      <div className="acts dlg-foot">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          Make token
        </Button>
      </div>
    </form>
  );
}
