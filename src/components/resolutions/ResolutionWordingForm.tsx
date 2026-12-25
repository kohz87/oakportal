"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { TextArea } from "@/components/ui/TextArea";
import { TextInput } from "@/components/ui/TextInput";

export interface ResolutionWordingFormProps {
  heading: string;
  /** Null for a resolution from a standard clause, whose wording is changed in the clause itself. */
  body: string | null;
  save: string;
  onSave: (heading: string, body: string) => void;
  onCancel: () => void;
}

// The heading of a resolution and, for one of its own, its wording.
export function ResolutionWordingForm({ heading: startHeading, body: startBody, save, onSave, onCancel }: ResolutionWordingFormProps) {
  const [heading, setHeading] = useState(startHeading);
  const [body, setBody] = useState(startBody ?? "");
  const missing = heading.trim() === "" || (startBody !== null && body.trim() === "");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    // The dialog may stand inside another form of the page.
    event.stopPropagation();
    if (!missing) onSave(heading.trim(), body.trim());
  };
  return (
    <form className="stack" onSubmit={submit}>
      <Field label="Heading">
        <TextInput value={heading} maxLength={300} onChange={(event) => setHeading(event.target.value)} />
      </Field>
      {startBody === null ? (
        <p className="sub">Its wording is the standard clause&apos;s.</p>
      ) : (
        <Field label="Wording">
          <TextArea rows={6} value={body} maxLength={20_000} onChange={(event) => setBody(event.target.value)} />
        </Field>
      )}
      <div className="acts">
        <Button type="button" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" disabled={missing}>
          {save}
        </Button>
      </div>
    </form>
  );
}
