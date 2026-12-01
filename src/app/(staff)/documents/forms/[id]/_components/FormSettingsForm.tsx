"use client";

import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { useActionState } from "react";
import { Button, Field, TextArea, TextInput } from "@/components/ui";
import { updateFormSettingsAction } from "../actions/update-form-settings-action";
import type { FormActionState } from "../../_lib/form-action-state";

export interface FormSettingsFormProps {
  formId: string;
  title: string;
  description: string;
  tags: string;
}

// Name, description and tags of the form. The public link does not change when these do.
export function FormSettingsForm({ formId, title, description, tags }: FormSettingsFormProps) {
  const [state, formAction, pending] = useActionState<FormActionState, FormData>(updateFormSettingsAction, null);
  useSavedToast(state, "Form settings saved");
  return (
    <form action={formAction} className="stack">
      <input type="hidden" name="formId" value={formId} />
      <Field label="Form name">
        <TextInput name="title" required maxLength={200} defaultValue={title} />
      </Field>
      <Field label="Description">
        <TextArea name="description" rows={3} maxLength={2000} defaultValue={description} />
      </Field>
      <Field label="Tags">
        <TextInput name="tags" maxLength={300} defaultValue={tags} placeholder="kyc, cdd" />
      </Field>
      <FormError state={state} />
      <div className="acts">
        <Button type="submit" variant="primary" disabled={pending}>Save changes</Button>
      </div>
    </form>
  );
}
