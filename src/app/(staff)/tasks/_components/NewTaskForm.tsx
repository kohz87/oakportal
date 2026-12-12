"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CompanyPicker } from "@/app/(staff)/_shared/CompanyPicker";
import { Button, CountedTextInput, Field, SelectInput, type SelectOption, useToast, WarnedDateInput } from "@/components/ui";
import type { ActionState } from "../../_shared/action-result";
import { FieldMessages } from "../../_shared/FieldMessages";
import { FormSummary } from "../../_shared/FormSummary";
import { useKeptForm } from "../../_shared/use-kept-form";
import type { FixedCompany } from "../../_shared/fixed-company";
import { FixedCompanyField } from "../../_shared/FixedCompanyField";
import type { PipelineChoice } from "../_lib/pipeline-choice";
import { createTaskAction } from "../actions/create-task-action";
import { PipelineSummary } from "./PipelineSummary";

export interface NewTaskFormProps {
  companies: SelectOption[] | null;
  owners: SelectOption[];
  pipelines: PipelineChoice[];
  /** The version id the Pipeline field starts on ("" for none). */
  defaultPipelineId: string;
  /** The company picked in the top bar, if any. */
  defaultCompanyId?: string;
  /** The signed-in person: the Owner starts as them. */
  defaultOwnerId?: string;
  /** The company the dialog was opened for (from its page): shown by name, not picked. */
  fixedCompany?: FixedCompany;
  onDone: () => void;
  onCancel: () => void;
}

const SHOWN_KEYS = ["title", "companyId"];

// Create task form: an optional title, a company (or the explicit choice of none), the pipeline, owner and due date. The priority
// starts at Medium and can be edited on the task's page. Without a pipeline the task is an ad hoc task. A failed save
// keeps everything typed and shows each message under its field; a saved task shows a "Task created" toast.
export function NewTaskForm({ companies, owners, pipelines, defaultPipelineId, defaultCompanyId, defaultOwnerId, fixedCompany, onDone, onCancel }: NewTaskFormProps) {
  const { state, blocked, formProps } = useKeptForm<ActionState<{ taskId: string }>>(createTaskAction, null);
  const { toast } = useToast();
  const router = useRouter();
  const [companyId, setCompanyId] = useState(defaultCompanyId ?? "");
  const [noCompany, setNoCompany] = useState(false);
  const [pipelineId, setPipelineId] = useState(defaultPipelineId);
  useEffect(() => {
    if (!state?.ok) return;
    const taskId = "taskId" in state ? state.taskId : null;
    toast("Task created", taskId ? { action: { label: "Open", onClick: () => router.push("/tasks/" + taskId) } } : undefined);
    onDone();
  }, [state, onDone, toast, router]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="svc-form">
      <FormSummary state={state} shownKeys={fixedCompany ? SHOWN_KEYS.filter((key) => key !== "companyId") : SHOWN_KEYS} />
      <Field label="Title (optional)">
        <CountedTextInput name="title" limit={300} placeholder="Filled in for you if left empty" autoComplete="off" />
        <FieldMessages name="title" messages={errors.title} />
      </Field>
      {fixedCompany ? (
        <FixedCompanyField company={fixedCompany} />
      ) : companies ? (
        <>
          <Field label="Company">
            <CompanyPicker name="companyId" options={companies} value={noCompany ? "" : companyId} onChange={setCompanyId} disabled={noCompany} />
            <FieldMessages name="companyId" messages={errors.companyId} />
          </Field>
          <label className="tgl">
            <input type="checkbox" name="noCompany" checked={noCompany} onChange={(event) => setNoCompany(event.target.checked)} />
            Internal task (no company)
          </label>
        </>
      ) : defaultCompanyId ? (
        <input type="hidden" name="companyId" value={defaultCompanyId} />
      ) : (
        <input type="hidden" name="noCompany" value="on" />
      )}
      <Field label="Pipeline">
        <SelectInput
          name="pipelineVersionId"
          options={[...pipelines.map(({ value, label }) => ({ value, label })), { value: "", label: "Ad hoc task" }]}
          value={pipelineId}
          onChange={(event) => setPipelineId(event.target.value)}
        />
      </Field>
      <PipelineSummary choice={pipelines.find((choice) => choice.value === pipelineId) ?? null} />
      {pipelines.length === 0 ? <p className="foot-note full">No pipelines yet. Set one up in Pipelines to start tasks from stages; until then this makes an ad hoc task.</p> : null}
      <Field label="Owner">
        <SelectInput name="ownerId" options={[{ value: "", label: "Unassigned" }, ...owners]} defaultValue={defaultOwnerId ?? ""} />
      </Field>
      <Field label="Due">
        <WarnedDateInput name="dueDate" />
        <FieldMessages name="dueDate" messages={errors.dueDate} />
      </Field>
      <div className="acts">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          Create task
        </Button>
      </div>
    </form>
  );
}
