"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useSavedToast } from "@/app/(staff)/_shared/use-saved-toast";
import { FormError } from "@/app/(staff)/_shared/FormError";

import { Button, Field, TextArea, TextInput } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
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
  const { state, blocked, formProps } = useKeptForm<FormActionState>(updateFormSettingsAction, null);
  useSavedToast(state, "Form settings saved");
  const errors = state && !state.ok ? state.fieldErrors : {};
  return (
    <form {...formProps} className="stack">
      <input type="hidden" name="formId" value={formId} />
      <Field label="Form name">
        <TextInput name="title" required maxLength={200} defaultValue={title} aria-invalid={errors.title ? true : undefined} />
        <FieldMessages name="title" messages={errors.title} />
      </Field>
      <Field label="Description">
        <TextArea name="description" rows={3} maxLength={2000} defaultValue={description} />
        <FieldMessages name="description" messages={errors.description} />
      </Field>
      <Field label="Tags">
        <TextInput name="tags" maxLength={300} defaultValue={tags} placeholder="kyc, cdd" />
        <FieldMessages name="tags" messages={errors.tags} />
      </Field>
      <FormError state={state} shownKeys={["title", "description", "tags"]} />
      <div className="acts">
        <Button type="submit" variant="primary" disabled={blocked}>Save changes</Button>
      </div>
    </form>
  );
}
