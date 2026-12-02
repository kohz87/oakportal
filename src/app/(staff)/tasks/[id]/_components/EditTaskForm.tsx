"use client";

import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, Field, SelectInput, TextArea, TextInput, UnsavedChangesGuard, WarnedDateInput, useDirtyForm, type SelectOption } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import type { ActionState } from "../../../_shared/action-result";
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
  const { state, blocked, formProps } = useKeptForm<ActionState>(updateTaskAction, null, "Task saved");
  const errors = state && !state.ok ? state.fieldErrors : {};
  const dirty = useDirtyForm(formProps.ref);
  return (
    <form {...formProps} className="stack">
      <UnsavedChangesGuard dirty={dirty} />
      <input type="hidden" name="taskId" value={props.taskId} />
      <Field label="Title">
        <TextInput name="title" required maxLength={300} defaultValue={props.title} aria-invalid={errors.title ? true : undefined} />
        <FieldMessages name="title" messages={errors.title} />
      </Field>
      {props.companies ? (
        <Field label="Company">
          <CompanyPicker name="companyId" options={props.companies} defaultValue={props.companyId} emptyLabel="Internal task (no company)" />
          <FieldMessages name="companyId" messages={errors.companyId} />
        </Field>
      ) : null}
      <Field label="Owner">
        <SelectInput name="ownerId" options={[{ value: "", label: "Unassigned" }, ...props.owners]} defaultValue={props.ownerId} />
        <FieldMessages name="ownerId" messages={errors.ownerId} />
      </Field>
      <Field label="Due">
        <WarnedDateInput name="dueDate" defaultValue={props.dueDate} />
        <FieldMessages name="dueDate" messages={errors.dueDate} />
      </Field>
      <Field label="Priority">
        <SelectInput name="priority" options={PRIORITY_OPTIONS} defaultValue={props.priority} />
        <FieldMessages name="priority" messages={errors.priority} />
      </Field>
      <Field label="Notes">
        <TextArea name="description" rows={3} maxLength={5000} defaultValue={props.description} />
        <FieldMessages name="description" messages={errors.description} />
      </Field>
      <FormError state={state} shownKeys={["title", "companyId", "ownerId", "dueDate", "priority", "description"]} />
      <div className="acts">
        <Button type="submit" variant="primary" disabled={blocked}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
