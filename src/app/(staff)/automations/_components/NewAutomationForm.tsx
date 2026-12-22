"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import { FormError } from "../../_shared/FormError";
import { useKeptForm } from "../../_shared/use-kept-form";
import type { ActionResult } from "../../_shared/action-result";
import { createAutomationAction } from "../actions/create-automation-action";
import { TRIGGER_LABEL } from "@/server/automations/automation-labels";
import { AUTOMATION_TRIGGERS } from "@/server/automations/automation-kinds";

export interface NewAutomationFormProps {
  forms: { id: string; title: string }[];
  initialFormId?: string;
  onCancel: () => void;
}

// The questions of a new automation: the trigger, the form it is for (responses only), and the name. It opens the builder when made.
export function NewAutomationForm({ forms, initialFormId, onCancel }: NewAutomationFormProps) {
  const router = useRouter();
  const { state, pending, blocked, formProps } = useKeptForm<ActionResult<{ id: string }> | null>(createAutomationAction, null);
  useEffect(() => {
    if (state && state.ok) router.push("/automations/" + state.id);
  }, [state, router]);
  const errors = state && !state.ok ? state.fieldErrors : {};
  const [trigger, setTrigger] = useState("FORM_SUBMITTED");
  return (
    <form {...formProps} className="stack">
      <Field label="When">
        <SelectInput name="trigger" value={trigger} onChange={(event) => setTrigger(event.target.value)} options={AUTOMATION_TRIGGERS.map((value) => ({ value, label: TRIGGER_LABEL[value] }))} />
      </Field>
      {trigger === "FORM_SUBMITTED" ? (
        <Field label="Form">
          <SelectInput name="formId" required defaultValue={initialFormId ?? ""} options={[{ value: "", label: "Choose a form" }, ...forms.map((form) => ({ value: form.id, label: form.title }))]} />
        </Field>
      ) : null}
      <Field label="Name">
        <TextInput name="name" required maxLength={200} aria-invalid={errors.name ? true : undefined} />
      </Field>
      <FormError state={state} shownKeys={["name", "formId", "trigger"]} />
      <div className="acts">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={blocked}>
          {pending ? "Creating…" : "Create automation"}
        </Button>
      </div>
    </form>
  );
}
