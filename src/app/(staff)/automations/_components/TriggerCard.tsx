import { Card, Field, SelectInput } from "@/components/ui";
import { TRIGGER_LABEL } from "@/server/automations/automation-labels";
import { AUTOMATION_TRIGGERS, type AutomationTriggerName } from "@/server/automations/automation-kinds";

export interface TriggerCardProps {
  trigger: AutomationTriggerName;
  formId: string | null;
  forms: { id: string; title: string }[];
  // The title of the chosen form when it is the saved one (null when it is not known).
  savedFormTitle: string | null;
  readOnly: boolean;
  onChange: (patch: { trigger?: AutomationTriggerName; formId?: string | null }) => void;
}

// The "When" card: the trigger and, for a response trigger, the form.
export function TriggerCard({ trigger, formId, forms, savedFormTitle, readOnly, onChange }: TriggerCardProps) {
  const options = forms.map((form) => ({ value: form.id, label: form.title }));
  // The chosen form is always offered: a viewer who cannot edit gets no list, and a form in the recycle bin is not on it.
  if (formId !== null && !forms.some((form) => form.id === formId)) options.push({ value: formId, label: savedFormTitle ?? "A form in the recycle bin" });
  return (
    <Card title="When">
      <div className="stack">
        <Field label="Trigger">
          <SelectInput
            aria-label="Trigger"
            disabled={readOnly}
            value={trigger}
            options={AUTOMATION_TRIGGERS.map((value) => ({ value, label: TRIGGER_LABEL[value] }))}
            onChange={(event) => onChange({ trigger: event.target.value as AutomationTriggerName })}
          />
        </Field>
        {trigger === "FORM_SUBMITTED" ? (
          <Field label="Form">
            <SelectInput
              aria-label="Form"
              disabled={readOnly}
              value={formId ?? ""}
              options={[{ value: "", label: "Choose a form" }, ...options]}
              onChange={(event) => onChange({ formId: event.target.value === "" ? null : event.target.value })}
            />
          </Field>
        ) : null}
      </div>
    </Card>
  );
}
