"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { useActionState, useRef } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, Field, SelectInput, TextArea, TextInput, UnsavedChangesGuard, WarnedDateInput, useDirtyForm, type SelectOption } from "@/components/ui";
import type { ActionState } from "../../../_shared/action-result";
import { failureMessages } from "../../../_shared/field-error-messages";
import { updateTaskAction } from "../../actions/update-task-action";

export interface EditTaskFormProps {
  taskId: string;
  title: string;
  description: string;
  companyId: string;
  ownerId: string;
  dueDate: string;
  priority: string;
  companies: SelectOption[] | null;
  owners: SelectOption[];
}

const PRIORITY_OPTIONS: SelectOption[] = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
];

// Edits the details of a task: title, company, owner, due date, priority and notes.
export function EditTaskForm(props: EditTaskFormProps) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(updateTaskAction, null);
  const messages = failureMessages(state);
  const formRef = useRef<HTMLFormElement>(null);
  useSavedToast(state, "Task saved", formRef);
  const dirty = useDirtyForm(formRef);
  return (
    <form ref={formRef} action={formAction} className="stack">
      <UnsavedChangesGuard dirty={dirty} />
      <input type="hidden" name="taskId" value={props.taskId} />
      <Field label="Title">
        <TextInput name="title" required maxLength={300} defaultValue={props.title} />
      </Field>
      {props.companies ? (
        <Field label="Company">
          <CompanyPicker name="companyId" options={props.companies} defaultValue={props.companyId} emptyLabel="Internal task (no company)" />
        </Field>
      ) : null}
      <Field label="Owner">
        <SelectInput name="ownerId" options={[{ value: "", label: "Unassigned" }, ...props.owners]} defaultValue={props.ownerId} />
      </Field>
      <Field label="Due">
        <WarnedDateInput name="dueDate" defaultValue={props.dueDate} />
      </Field>
      <Field label="Priority">
        <SelectInput name="priority" options={PRIORITY_OPTIONS} defaultValue={props.priority} />
      </Field>
      <Field label="Notes">
        <TextArea name="description" rows={3} maxLength={5000} defaultValue={props.description} />
      </Field>
      {messages.map((message, index) => (
        <p key={index} role="alert" className="form-error full">
          {message}
        </p>
      ))}
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
