import { Field, SelectInput, TextInput } from "@/components/ui";

export interface StartTaskSettings {
  pipelineId: string;
  titleTemplate: string;
  dueInDays: number | null;
  priority: "LOW" | "MEDIUM" | "HIGH";
}

export interface StartTaskStepFieldsProps {
  settings: StartTaskSettings;
  pipelines: readonly { id: string; name: string }[];
  // The form questions whose answer the title can name (none for other triggers).
  answerChoices?: readonly { key: string; label: string }[];
  readOnly: boolean;
  onChange: (patch: Partial<StartTaskSettings>) => void;
}

// The settings of "Start a task": the pipeline, the title, the due date in days and the priority. The task starts with its stages waiting
// for people; nothing in it runs by itself.
export function StartTaskStepFields({ settings, pipelines, answerChoices = [], readOnly, onChange }: StartTaskStepFieldsProps) {
  return (
    <div className="stack">
      <Field label="Pipeline">
        <SelectInput
          aria-label="Pipeline"
          disabled={readOnly}
          value={settings.pipelineId}
          options={[
            { value: "", label: "Choose a pipeline" },
            ...pipelines.map((pipeline) => ({ value: pipeline.id, label: pipeline.name })),
            ...(settings.pipelineId !== "" && !pipelines.some((pipeline) => pipeline.id === settings.pipelineId) ? [{ value: settings.pipelineId, label: "A pipeline that is not available" }] : []),
          ]}
          onChange={(event) => onChange({ pipelineId: event.target.value })}
        />
      </Field>
      <Field label="Task title">
        <TextInput
          aria-label="Task title"
          disabled={readOnly}
          maxLength={300}
          value={settings.titleTemplate}
          onChange={(event) => onChange({ titleTemplate: event.target.value })}
        />
        <p className="muted">Use {"{{form.title}}"}, {"{{company.name}}"} or {"{{pipeline.name}}"}. Leave empty to use {"the pipeline's name"}.</p>
      </Field>
      {answerChoices.length > 0 && !readOnly ? (
        <Field label="Add an answer to the title">
          <SelectInput
            aria-label="Add an answer to the title"
            value=""
            options={[{ value: "", label: "Choose a question" }, ...answerChoices.map((choice) => ({ value: choice.key, label: choice.label }))]}
            onChange={(event) => onChange({ titleTemplate: (settings.titleTemplate + " {{answer." + event.target.value + "}}").trim().slice(0, 300) })}
          />
        </Field>
      ) : null}
      <Field label="Due in days">
        <TextInput
          aria-label="Due in days"
          type="number"
          min={0}
          max={365}
          disabled={readOnly}
          value={settings.dueInDays === null ? "" : String(settings.dueInDays)}
          onChange={(event) => onChange({ dueInDays: event.target.value === "" ? null : Number(event.target.value) })}
        />
        <p className="muted">Leave empty for no due date.</p>
      </Field>
      <Field label="Priority">
        <SelectInput
          aria-label="Priority"
          disabled={readOnly}
          value={settings.priority}
          options={[
            { value: "LOW", label: "Low" },
            { value: "MEDIUM", label: "Medium" },
            { value: "HIGH", label: "High" },
          ]}
          onChange={(event) => onChange({ priority: event.target.value as StartTaskSettings["priority"] })}
        />
      </Field>
    </div>
  );
}
