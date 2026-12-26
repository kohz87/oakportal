"use client";

import { useState, type FormEvent } from "react";
import { Button, Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import { SECTION_KIND_OPTIONS } from "@/lib/templates/library/section-kind-options";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import type { NewSectionValues } from "./new-section-values";
import { StartChoice } from "./StartChoice";

export interface WriteSectionFormProps {
  /** Leave out the kinds that say nothing here, by category. */
  without?: readonly string[];
  busy?: boolean;
  /** Why it could not be added. */
  error?: string | null;
  onAdd: (values: NewSectionValues) => void;
  onCancel: () => void;
}

// A new section to write: its name, kind, wording and how it starts. The library, a template and a document ask the same.
export function WriteSectionForm({ without = [], busy = false, error = null, onAdd, onCancel }: WriteSectionFormProps) {
  const [values, setValues] = useState<NewSectionValues>({ name: "", category: SECTION_KINDS.resolution.category, wording: "", use: "on" });
  const [asked, setAsked] = useState(false);
  const set = (changes: Partial<NewSectionValues>) => setValues({ ...values, ...changes });
  const isNameless = asked && values.name.trim() === "";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAsked(true);
    if (values.name.trim() !== "" && !busy) onAdd(values);
  };
  const problem = isNameless ? "Give the section a name." : error;
  return (
    <form onSubmit={submit} className="stack form-gap" noValidate>
      <Field label="Name">
        <TextInput name="name" maxLength={200} autoComplete="off" value={values.name} aria-invalid={isNameless} onChange={(event) => set({ name: event.target.value })} />
      </Field>
      <Field label="Kind">
        <SelectInput name="kind" value={values.category} options={SECTION_KIND_OPTIONS.filter((one) => !without.includes(one.value))} onChange={(event) => set({ category: event.target.value })} />
      </Field>
      <Field label="Wording">
        <TextArea name="wording" rows={4} placeholder={values.category === SECTION_KINDS.resolution.category ? "that …" : undefined} value={values.wording} onChange={(event) => set({ wording: event.target.value })} />
      </Field>
      <StartChoice value={values.use} onChange={(use) => set({ use })} />
      {problem ? <p role="alert" className="form-error">{problem}</p> : null}
      <div className="acts end">
        <Button onClick={onCancel} disabled={busy}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={busy}>
          Add section
        </Button>
      </div>
    </form>
  );
}
