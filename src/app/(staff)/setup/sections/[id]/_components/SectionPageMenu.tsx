"use client";

import { useState, useTransition, type ReactNode } from "react";
import { Button, Dialog, Field, MoreMenu, TextInput, useToast } from "@/components/ui";
import { discardSectionDraftAction } from "../actions/discard-section-draft-action";
import type { SectionValues } from "../_lib/section-values";

export interface SectionPageMenuProps {
  id: string;
  values: SectionValues;
  onChange: (changes: Partial<SectionValues>) => void;
  hasDraft: boolean;
  canUpdate: boolean;
  /** The published wording filled in with a client. */
  preview: ReactNode;
}

// The "…" menu of a section's page: a preview, its details, and Discard draft. "Move to recycle bin" goes last here.
export function SectionPageMenu({ id, values, onChange, hasDraft, canUpdate, preview }: SectionPageMenuProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState<"preview" | "details" | null>(null);
  const [pending, start] = useTransition();
  const close = () => setOpen(null);
  const discard = () =>
    start(async () => {
      const result = await discardSectionDraftAction(id);
      toast(result.ok ? "Draft discarded." : (result.error ?? "The draft could not be discarded."));
    });
  return (
    <>
      <MoreMenu label="More for this section">
        {(done) => (
          <>
            <button type="button" onClick={() => { done(); setOpen("preview"); }}>Preview</button>
            <button type="button" onClick={() => { done(); setOpen("details"); }}>Details</button>
            {hasDraft && canUpdate ? <button type="button" disabled={pending} onClick={() => { done(); discard(); }}>Discard draft</button> : null}
          </>
        )}
      </MoreMenu>
      <Dialog open={open === "preview"} onClose={close} label="Preview">
        <h2>Preview</h2>
        {preview}
      </Dialog>
      <Dialog open={open === "details"} onClose={close} label="Details" keepWhenTyped>
        <h2>Details</h2>
        <div className="stack form-gap">
          <Field label="Reference name">
            <TextInput value={values.name} maxLength={100} onChange={(event) => onChange({ name: event.target.value })} />
          </Field>
          <Field label="Description">
            <TextInput value={values.description} maxLength={1000} onChange={(event) => onChange({ description: event.target.value })} />
          </Field>
          <p className="foot-note">{"Templates find the section by its reference name: {{> " + values.name + "}}. Changes here are kept when you publish."}</p>
          <div className="acts end">
            <Button variant="primary" onClick={close}>Done</Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
