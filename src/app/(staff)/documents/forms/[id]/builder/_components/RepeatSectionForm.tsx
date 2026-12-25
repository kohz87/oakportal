"use client";

import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { SelectInput } from "@/components/ui/SelectInput";
import { TextInput } from "@/components/ui/TextInput";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import type { RepeatSettings } from "@/server/forms/repeat/repeat-types";
import { saveRepeatSectionAction } from "../actions/save-repeat-section-action";
import type { FormActionState } from "../../../_lib/form-action-state";

export interface RepeatSectionFormProps {
  formId: string;
  fieldId: string;
  /** The marker as the page opened with it (see EditableField.version). */
  version: string;
  title: string;
  settings: RepeatSettings;
  members: { key: string; label: string }[];
  /** The total question already saved: kept as a choice even when it is not one of the members, so a save never erases it. */
  storedTotalKey?: string | null;
  /** The save, wrapped by the drawer body, which also says that it worked. */
  action?: (previous: FormActionState, formData: FormData) => Promise<FormActionState>;
}

// The start marker's settings in the builder drawer: title, labels, fewest and most entries, and the running total.
// One Save. Blank most-entries or total boxes mean no limit or no total. Plain words only, no key names on screen.
export function RepeatSectionForm({ formId, fieldId, version, title, settings, members, storedTotalKey = null, action = saveRepeatSectionAction }: RepeatSectionFormProps) {
  const { state, blocked, formProps } = useKeptForm<FormActionState>(action, null);
  const total = settings.total;
  const errors = state && !state.ok ? state.fieldErrors : {};
  const totalChoices = [{ value: "", label: "No total" }, ...members.map((member) => ({ value: member.key, label: member.label }))];
  if (storedTotalKey && !members.some((member) => member.key === storedTotalKey)) totalChoices.push({ value: storedTotalKey, label: "A question that is no longer in this section" });
  return (
    <form {...formProps} className="stack repeat-section-form">
      <input type="hidden" name="formId" value={formId} />
      <input type="hidden" name="fieldId" value={fieldId} />
      <input type="hidden" name="seenVersion" value={version} />
      <FormError state={state} />
      <Field label="Title">
        <TextInput name="title" defaultValue={title} maxLength={200} required />
        <FieldMessages name="title" messages={errors.title} />
      </Field>
      <Field label="Add button label">
        <TextInput name="addLabel" defaultValue={settings.addLabel} maxLength={80} />
        <FieldMessages name="addLabel" messages={errors.addLabel} />
      </Field>
      <Field label="Entry label">
        <TextInput name="itemLabel" defaultValue={settings.itemLabel ?? ""} maxLength={80} aria-describedby={fieldId + "-item-help"} />
        <FieldMessages name="itemLabel" messages={errors.itemLabel} />
        <p id={fieldId + "-item-help"} className="foot-note">Shown as Director 1, Director 2</p>
      </Field>
      <Field label="Fewest entries">
        <TextInput name="minItems" type="number" inputMode="numeric" min={1} max={50} defaultValue={settings.minItems} />
        <FieldMessages name="minItems" messages={errors.minItems} />
      </Field>
      <Field label="Most entries">
        <TextInput name="maxItems" type="number" inputMode="numeric" min={1} max={50} defaultValue={settings.maxItems ?? ""} placeholder="No limit" />
        <FieldMessages name="maxItems" messages={errors.maxItems} />
      </Field>
      <Field label="Show a running total of">
        <SelectInput name="totalFieldKey" defaultValue={total?.fieldKey ?? ""} options={totalChoices} />
        <FieldMessages name="totalFieldKey" messages={errors.totalFieldKey} />
      </Field>
      <Field label="Total label">
        <TextInput name="totalLabel" defaultValue={total?.label ?? "Total"} maxLength={80} />
        <FieldMessages name="totalLabel" messages={errors.totalLabel} />
      </Field>
      <Field label="Total unit">
        <TextInput name="totalSuffix" defaultValue={total?.suffix ?? ""} maxLength={10} />
        <FieldMessages name="totalSuffix" messages={errors.totalSuffix} />
      </Field>
      <Field label="Total should equal">
        <TextInput name="totalTarget" type="number" inputMode="decimal" defaultValue={total?.target ?? ""} />
        <FieldMessages name="totalTarget" messages={errors.totalTarget} />
      </Field>
      <Button type="submit" variant="primary" disabled={blocked} aria-busy={blocked || undefined}>
        Save section
      </Button>
    </form>
  );
}
