"use client";

import { useActionState, useEffect, useState } from "react";
import { Button, Field, SelectInput, TextInput, type SelectOption } from "@/components/ui";
import type { ActionState } from "../../_shared/action-result";
import { failureMessages } from "../../_shared/field-error-messages";
import { createTaskAction } from "../actions/create-task-action";

export interface NewTaskFormProps {
  companies: SelectOption[] | null;
  owners: SelectOption[];
  pipelines: SelectOption[];
  /** The company picked in the top bar, if any. */
  defaultCompanyId?: string;
  /** The signed-in person: the Owner starts as them. */
  defaultOwnerId?: string;
  onDone: () => void;
  onCancel: () => void;
}

// Create task form (mockup: Company, Pipeline, Owner, Due). The server builds the title from the pipeline and the company and the
// priority starts at Medium; both can be edited on the task's page. Without a pipeline the task is an ad hoc task.
export function NewTaskForm({ companies, owners, pipelines, defaultCompanyId, defaultOwnerId, onDone, onCancel }: NewTaskFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(createTaskAction, null);
  const [companyId, setCompanyId] = useState(defaultCompanyId ?? "");
  const [pipelineId, setPipelineId] = useState(() => {
    const first = pipelines.find((option) => typeof option !== "string" && option.label === "Client Onboarding") ?? pipelines[0];
    return first === undefined ? "" : typeof first === "string" ? first : first.value;
  });
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const messages = failureMessages(state);
  return (
    <form action={formAction} className="svc-form">
      {companies ? (
        <Field label="Company">
          <SelectInput
            name="companyId"
            options={[{ value: "", label: "No company" }, ...companies]}
            value={companyId}
            onChange={(event) => setCompanyId(event.target.value)}
          />
        </Field>
      ) : null}
      <Field label="Pipeline">
        <SelectInput
          name="pipelineVersionId"
          options={[...pipelines, { value: "", label: "Ad hoc task" }]}
          value={pipelineId}
          onChange={(event) => setPipelineId(event.target.value)}
        />
      </Field>
      {pipelines.length === 0 ? <p className="foot-note full">No pipelines yet. Set one up in Pipelines to start tasks from stages; until then this makes an ad hoc task.</p> : null}
      <Field label="Owner">
        <SelectInput name="ownerId" options={[{ value: "", label: "Unassigned" }, ...owners]} defaultValue={defaultOwnerId ?? ""} />
      </Field>
      <Field label="Due">
        <TextInput name="dueDate" type="date" />
      </Field>
      {messages.map((message, index) => (
        <p key={index} role="alert" className="form-error full">
          {message}
        </p>
      ))}
      <div className="acts">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          Create task
        </Button>
      </div>
    </form>
  );
}
