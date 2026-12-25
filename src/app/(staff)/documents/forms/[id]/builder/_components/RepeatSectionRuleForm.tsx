"use client";

import { Button } from "@/components/ui/Button";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import type { FormActionState } from "../../../_lib/form-action-state";
import type { EditableField, RuleSourceField } from "../_lib/editable-field";
import { saveFormFieldAction } from "../actions/save-form-field-action";
import { FieldConditionsEditor } from "./FieldConditionsEditor";

export interface RepeatSectionRuleFormProps {
  formId: string;
  field: EditableField;
  earlierFields: RuleSourceField[];
  /** The save, wrapped by the drawer body, which also says that it worked. */
  action?: (previous: FormActionState, formData: FormData) => Promise<FormActionState>;
}

// The show or hide rule of a whole repeating section, on its start marker: the same conditions editor as on any question, saved with
// the question save (the marker's title stays as it is, and a rule is only written once the person has changed it).
export function RepeatSectionRuleForm({ formId, field, earlierFields, action = saveFormFieldAction }: RepeatSectionRuleFormProps) {
  const { state, blocked, formProps } = useKeptForm<FormActionState>(action, null);
  return (
    <form {...formProps} className="stack">
      <input type="hidden" name="formId" value={formId} />
      <input type="hidden" name="fieldId" value={field.id} />
      <input type="hidden" name="seenVersion" value={field.version} />
      <input type="hidden" name="label" value={field.label ?? ""} />
      <FormError state={state} />
      <FieldConditionsEditor formId={formId} field={field} earlierFields={earlierFields} subject="section" />
      <Button type="submit" variant="primary" disabled={blocked} aria-busy={blocked || undefined}>
        Save rule
      </Button>
    </form>
  );
}
