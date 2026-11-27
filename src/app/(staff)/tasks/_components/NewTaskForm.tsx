"use client";

import { useActionState, useEffect } from "react";
import { Button, Field, SelectInput, TextInput, type SelectOption } from "@/components/ui";
import type { ActionState } from "../../_shared/action-result";
import { failureMessages } from "../../_shared/field-error-messages";
import { createTaskAction } from "../actions/create-task-action";

export interface NewTaskFormProps {
  companies: SelectOption[] | null;
  owners: SelectOption[];
  pipelines: SelectOption[];
  onDone: () => void;
  onCancel: () => void;
}

const PRIORITY_OPTIONS: SelectOption[] = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
];

// Create task form. Without a pipeline the task is an ad hoc task.
export function NewTaskForm({ companies, owners, pipelines, onDone, onCancel }: NewTaskFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(createTaskAction, null);
  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);
  const messages = failureMessages(state);
  return (
    <form action={formAction} className="svc-form">
      <Field label="Title">
        <TextInput name="title" required maxLength={300} />
      </Field>
      {companies ? (
        <Field label="Company">
          <SelectInput name="companyId" options={[{ value: "", label: "No company" }, ...companies]} defaultValue="" />
        </Field>
      ) : null}
      <Field label="Pipeline">
        <SelectInput name="pipelineVersionId" options={[{ value: "", label: "Ad hoc task" }, ...pipelines]} defaultValue="" />
      </Field>
      <Field label="Owner">
        <SelectInput name="ownerId" options={[{ value: "", label: "Unassigned" }, ...owners]} defaultValue="" />
      </Field>
      <Field label="Due">
        <TextInput name="dueDate" type="date" />
      </Field>
      <Field label="Priority">
        <SelectInput name="priority" options={PRIORITY_OPTIONS} defaultValue="MEDIUM" />
      </Field>
      {messages.map((message, index) => (
        <p key={index} role="alert" className="form-error full">
          {message}
        </p>
      ))}
      <div className="svc-actions">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          Create task
        </Button>
      </div>
    </form>
  );
}
