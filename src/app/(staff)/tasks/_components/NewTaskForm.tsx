"use client";

import { useActionState, useEffect, useState } from "react";
import { Button, Field, SelectInput, TextInput, type SelectOption } from "@/components/ui";
import type { ActionState } from "../../_shared/action-result";
import { failureMessages } from "../../_shared/field-error-messages";
import { optionLabel } from "../../_shared/option-label";
import { createTaskAction } from "../actions/create-task-action";

export interface NewTaskFormProps {
  companies: SelectOption[] | null;
  owners: SelectOption[];
  pipelines: SelectOption[];
  /** The company picked in the top bar, if any. */
  defaultCompanyId?: string;
  onDone: () => void;
  onCancel: () => void;
}

// Create task form (mockup: Company, Pipeline, Owner, Due). The title comes from the pipeline and the company and the
// priority starts at Medium; both can be edited on the task's page. Without a pipeline the task is an ad hoc task.
export function NewTaskForm({ companies, owners, pipelines, defaultCompanyId, onDone, onCancel }: NewTaskFormProps) {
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
  const base = pipelineId ? optionLabel(pipelines, pipelineId) : "Ad hoc task";
  const company = companyId ? optionLabel(companies, companyId) : "";
  const title = (company ? base + " - " + company : base).slice(0, 300);
  return (
    <form action={formAction} className="svc-form">
      <input type="hidden" name="title" value={title} />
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
      <Field label="Owner">
        <SelectInput name="ownerId" options={[{ value: "", label: "Unassigned" }, ...owners]} defaultValue="" />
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
