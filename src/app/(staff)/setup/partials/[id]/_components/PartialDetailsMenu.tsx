"use client";

import { useState } from "react";
import { Button, Dialog, Field, MoreMenu, SelectInput, TextInput } from "@/components/ui";
import { PARTIAL_CATEGORY_OPTIONS } from "../../../_lib/template-options";

export interface PartialDetails {
  name: string;
  displayName: string;
  category: string;
  description: string;
}

export interface PartialDetailsMenuProps {
  value: PartialDetails;
  onChange: (next: PartialDetails) => void;
}

// The editor card's "…" menu: Edit details opens a dialog with the reference name, display name, category and description.
// The values live in the editor, which sends them with the wording when the version is published.
export function PartialDetailsMenu({ value, onChange }: PartialDetailsMenuProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <MoreMenu label="More actions for this partial">
        {(close) => (
          <button type="button" onClick={() => { close(); setOpen(true); }}>Edit details</button>
        )}
      </MoreMenu>
      <Dialog open={open} onClose={() => setOpen(false)} label="Partial details">
        <h2>Partial details</h2>
        <div className="stack form-gap">
          <Field label="Reference name">
            <TextInput value={value.name} onChange={(event) => onChange({ ...value, name: event.target.value })} required maxLength={100} pattern="[a-z][a-z0-9_-]*" />
          </Field>
          <Field label="Display name">
            <TextInput value={value.displayName} onChange={(event) => onChange({ ...value, displayName: event.target.value })} maxLength={200} />
          </Field>
          <Field label="Category">
            <SelectInput value={value.category} onChange={(event) => onChange({ ...value, category: event.target.value })} options={PARTIAL_CATEGORY_OPTIONS} />
          </Field>
          <Field label="Description">
            <TextInput value={value.description} onChange={(event) => onChange({ ...value, description: event.target.value })} maxLength={1000} />
          </Field>
          <div className="acts end">
            <Button variant="primary" onClick={() => setOpen(false)}>Done</Button>
          </div>
          <span className="foot-note">The details are saved when you publish the version.</span>
        </div>
      </Dialog>
    </>
  );
}
