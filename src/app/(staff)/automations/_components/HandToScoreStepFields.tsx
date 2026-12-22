import { Field, SelectInput, TextArea } from "@/components/ui";
import { SCORE_INSTRUCTION_MAX } from "@/lib/automations/score-instruction-limits";

export interface HandToScoreSettings {
  what: string;
  instruction: string;
}

export interface HandToScoreStepFieldsProps {
  settings: HandToScoreSettings;
  trigger: "FORM_SUBMITTED" | "ENVELOPE_COMPLETED" | "DOCUMENT_FINALISED" | "COMPANY_CREATED";
  // The Start a task steps above this one, numbered as the list shows them.
  taskSteps: readonly { number: number; name: string }[];
  readOnly: boolean;
  onChange: (patch: Partial<HandToScoreSettings>) => void;
}

// The settings of "Hand to Score": what to send and what Score should do. The vault copy is offered only with the document-finalised trigger, and a
// task only from a Start a task step above this one. The step is refused while Score may contact clients without approval.
export function HandToScoreStepFields({ settings, trigger, taskSteps, readOnly, onChange }: HandToScoreStepFieldsProps) {
  const taskValues = taskSteps.map((step) => "task_from_step:" + String(step.number));
  const chosenIsGone = settings.what.startsWith("task_from_step:") && !taskValues.includes(settings.what);
  return (
    <div className="stack">
      <Field label="What to hand to Score">
        <SelectInput
          aria-label="What to hand to Score"
          disabled={readOnly}
          value={settings.what}
          options={[
            { value: "", label: "Choose what to hand" },
            { value: "company", label: "The company" },
            { value: "intake_item", label: "The intake item" },
            ...(trigger === "DOCUMENT_FINALISED" ? [{ value: "finalised_vault_copy", label: "The finalised vault copy" }] : []),
            ...taskSteps.map((step) => ({ value: "task_from_step:" + String(step.number), label: "The task from step " + String(step.number) + " (" + step.name + ")" })),
            ...(chosenIsGone ? [{ value: settings.what, label: "A step that is no longer above this one" }] : []),
          ]}
          onChange={(event) => onChange({ what: event.target.value })}
        />
        <p className="muted">The step does not run while a tool that contacts clients is on in Setup › MCP and agents › Acts directly. Other tools there still run without approval.</p>
      </Field>
      <Field label="What Score should do">
        <TextArea
          aria-label="What Score should do"
          disabled={readOnly}
          maxLength={SCORE_INSTRUCTION_MAX}
          rows={3}
          value={settings.instruction}
          onChange={(event) => onChange({ instruction: event.target.value })}
        />
        <p className="muted">Up to {SCORE_INSTRUCTION_MAX} characters. It is sent as the first line Score reads.</p>
      </Field>
    </div>
  );
}
