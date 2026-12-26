"use client";

import { useState, type FormEvent } from "react";
import { Button, Field, SelectInput, TextArea, TextInput } from "@/components/ui";
import { SECTION_KIND_OPTIONS } from "@/lib/templates/library/section-kind-options";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import type { NewSectionValues, SignedBy } from "@/lib/templates/library/new-section-values";
import { StartChoice } from "./StartChoice";

const SIGNATURES = "SIGNATURES";
const SIGNED_BY: { value: SignedBy; label: string }[] = [
  { value: "directors", label: "Director" },
  { value: "shareholders", label: "Shareholder" },
  { value: "officers", label: "Officer" },
  { value: "nobody", label: "Nobody (one block)" },
];

export interface WriteSectionFormProps {
  /** Offers the kind "Signatures", which makes the blocks and for whom they are in one go. */
  signatures?: boolean;
  /** Leave out the kinds that say nothing here, by category. */
  without?: readonly string[];
  /** Asks whether it is always on and how it starts. A section of one document is simply on. */
  asksStart?: boolean;
  /** The one that is changed, instead of a new one. */
  from?: { name: string; wording: string };
  busy?: boolean;
  /** Why it could not be added. */
  error?: string | null;
  onAdd: (values: NewSectionValues) => void;
  onCancel: () => void;
}

// A new section to write: its name, kind, wording and how it starts. The library, a template and a document ask the same; only a template has signature blocks here.
export function WriteSectionForm({ signatures = false, without = [], asksStart = true, from, busy = false, error = null, onAdd, onCancel }: WriteSectionFormProps) {
  const [values, setValues] = useState<NewSectionValues>({ name: from?.name ?? "", category: SECTION_KINDS.resolution.category, wording: from?.wording ?? "", use: "on" });
  const [asked, setAsked] = useState(false);
  const set = (changes: Partial<NewSectionValues>) => setValues({ ...values, ...changes });
  const { signs } = values;
  // Signature blocks are called that until somebody gives them another name.
  const name = values.name.trim() || (signs ? "Signatures" : "");
  const kinds = [...SECTION_KIND_OPTIONS.filter((one) => !without.includes(one.value)), ...(signatures ? [{ value: SIGNATURES, label: "Signatures" }] : [])];
  const isNameless = asked && name === "";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAsked(true);
    if (name !== "" && !busy) onAdd({ ...values, name });
  };
  const problem = isNameless ? "Give the section a name." : error;
  return (
    <form onSubmit={submit} className="stack form-gap" noValidate>
      <Field label="Name">
        <TextInput name="name" maxLength={200} placeholder={signs ? "Signatures" : undefined} autoComplete="off" value={values.name} aria-invalid={isNameless} onChange={(event) => set({ name: event.target.value })} />
        {values.category === SECTION_KINDS.resolution.category ? <span className="foot-note">Its name is printed as its heading.</span> : null}
      </Field>
      {kinds.length > 1 ? (
        <Field label="Kind">
          <SelectInput
            name="kind"
            value={signs ? SIGNATURES : values.category}
            options={kinds}
            // Whoever signs always does, so it starts as always on.
            onChange={(event) => set(event.target.value === SIGNATURES ? { category: SECTION_KINDS.ordinary.category, signs: "directors", use: "required" } : { category: event.target.value, signs: undefined, ...(signs ? { use: "on" as const } : {}) })}
          />
        </Field>
      ) : null}
      {signs ? (
        <Field label="For each">
          <SelectInput name="signs" value={signs} options={SIGNED_BY} onChange={(event) => set({ signs: event.target.value as SignedBy })} />
        </Field>
      ) : null}
      <Field label={signs ? "Words above the signature (optional)" : "Wording"}>
        <TextArea name="wording" rows={signs ? 2 : 4} placeholder={values.category === SECTION_KINDS.resolution.category ? "that …" : undefined} value={values.wording} onChange={(event) => set({ wording: event.target.value })} />
      </Field>
      {asksStart ? <StartChoice value={values.use} onChange={(use) => set({ use })} /> : null}
      {problem ? <p role="alert" className="form-error">{problem}</p> : null}
      <div className="acts end">
        <Button onClick={onCancel} disabled={busy}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={busy}>
          {from ? "Done" : "Add section"}
        </Button>
      </div>
    </form>
  );
}
