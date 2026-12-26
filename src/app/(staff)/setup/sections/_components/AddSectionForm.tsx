"use client";

import { unstable_rethrow, useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { Button, Field, SelectInput, TextArea, TextInput, useToast } from "@/components/ui";
import { SECTION_KIND_OPTIONS } from "@/lib/templates/library/section-kind-options";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import type { SectionUse } from "@/lib/templates/sections/oak-node-schemas";
import { createSectionAction } from "../actions/create-section-action";
import { StartChoice } from "./StartChoice";

// What a new section of the library starts with. Adding it opens its page.
export function AddSectionForm({ onCancel }: { onCancel: () => void }) {
  const router = useRouter();
  const { toast } = useToast();
  const [pending, start] = useTransition();
  const [name, setName] = useState("");
  const [category, setCategory] = useState<string>(SECTION_KINDS.resolution.category);
  const [wording, setWording] = useState("");
  const [use, setUse] = useState<SectionUse>("on");
  const [error, setError] = useState<string | null>(null);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim() === "") return setError("Give the section a name.");
    setError(null);
    start(async () => {
      try {
        const result = await createSectionAction({ name, category, wording, use });
        if (!result.ok || !result.id) return setError(result.error ?? "The section could not be added.");
        toast("Section added to the library.");
        router.push("/setup/sections/" + result.id);
      } catch (err) {
        unstable_rethrow(err);
        setError("Couldn't reach the server. Check your connection and try again.");
      }
    });
  };
  return (
    <form onSubmit={submit} className="stack form-gap" noValidate>
      <Field label="Name">
        <TextInput name="name" maxLength={200} autoComplete="off" value={name} aria-invalid={error !== null && name.trim() === ""} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Kind">
        <SelectInput name="kind" value={category} options={SECTION_KIND_OPTIONS} onChange={(event) => setCategory(event.target.value)} />
      </Field>
      <Field label="Wording">
        <TextArea name="wording" rows={4} placeholder={category === SECTION_KINDS.resolution.category ? "that …" : undefined} value={wording} onChange={(event) => setWording(event.target.value)} />
      </Field>
      <StartChoice value={use} onChange={setUse} />
      {error ? <p role="alert" className="form-error">{error}</p> : null}
      <div className="acts end">
        <Button onClick={onCancel} disabled={pending}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={pending}>
          Add section
        </Button>
      </div>
    </form>
  );
}
