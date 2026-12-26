"use client";

import { useActionState } from "react";
import { Button, Field, SelectInput } from "@/components/ui";
import type { ActionResult } from "../../_shared/action-result";
import { FormError } from "../../_shared/FormError";
import { chooseTemplateAction } from "../actions/choose-template-action";

export interface ChooseTemplateForStepProps {
  stepRunId: string;
  /** The templates in use, by name. */
  templates: readonly { id: string; name: string }[];
}

// The "Choose template" control on a run step whose template is gone. The choice is for this step only: the automation itself is changed in its builder.
export function ChooseTemplateForStep({ stepRunId, templates }: ChooseTemplateForStepProps) {
  const [state, formAction, pending] = useActionState<ActionResult | null, FormData>(chooseTemplateAction, null);
  // No browser bubble: the server refuses an empty choice with "Choose a template.", shown below.
  return (
    <form action={formAction} className="stack" noValidate>
      <input type="hidden" name="stepRunId" value={stepRunId} />
      <Field label="Template for this step">
        <SelectInput name="templateId" defaultValue="" options={[{ value: "", label: "Choose a template" }, ...templates.map((one) => ({ value: one.id, label: one.name }))]} />
      </Field>
      <div>
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Saving…" : "Choose template"}
        </Button>
      </div>
      <FormError state={state} />
    </form>
  );
}
