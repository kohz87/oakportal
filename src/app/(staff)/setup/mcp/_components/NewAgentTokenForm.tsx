"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";

import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { createAgentTokenAction } from "../actions/create-agent-token-action";
import type { McpActionState } from "../_lib/mcp-action-state";
import { TokenReveal } from "./TokenReveal";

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
  const { state, blocked, formProps } = useKeptForm(createAgentTokenAction, INITIAL);
  if (state.revealed) {
    return <TokenReveal token={state.revealed.token} message={"Token made for " + state.revealed.label + "."} onClose={onClose} />;
  }
  const errors = state.fieldErrors ?? {};
  return (
    <form {...formProps} className="stack">
      <Field label="Agent name">
        <TextInput name="name" required maxLength={80} placeholder="For example Claude Desktop" aria-invalid={errors.name ? true : undefined} />
        <FieldMessages name="name" messages={errors.name} />
      </Field>
      <Field label="Token expires">
        <SelectInput name="expiresInDays" defaultValue="90" options={EXPIRY_OPTIONS} />
        <FieldMessages name="expiresInDays" messages={errors.expiresInDays} />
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
      <FormError state={state} shownKeys={["name", "expiresInDays"]} />
      <div className="acts dlg-foot">
        <Button onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          Make token
        </Button>
      </div>
    </form>
  );
}
