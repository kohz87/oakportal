"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { Button, Dialog, Field, KeyValue, MoreMenu, TextInput, useToast } from "@/components/ui";
import { MoveToBinDialog } from "../../../bin/_components/MoveToBinDialog";
import { discardSectionDraftAction } from "../actions/discard-section-draft-action";
import type { SectionValues } from "../_lib/section-values";

export interface SectionPageMenuProps {
  id: string;
  /** Its published name. */
  title: string;
  values: SectionValues;
  onChange: (changes: Partial<SectionValues>) => void;
  hasDraft: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  /** The published wording filled in with a client. */
  preview: ReactNode;
}

// The "…" menu of a section's page: a preview, its details, Discard draft and, last, Move to recycle bin.
export function SectionPageMenu({ id, title, values, onChange, hasDraft, canUpdate, canDelete, preview }: SectionPageMenuProps) {
  const { toast } = useToast();
  const router = useRouter();
  const [open, setOpen] = useState<"preview" | "details" | "bin" | null>(null);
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
            {canDelete ? <button type="button" onClick={() => { done(); setOpen("bin"); }}>Move to recycle bin</button> : null}
          </>
        )}
      </MoreMenu>
      {open === "bin" ? <MoveToBinDialog kind="section" items={[{ id, name: title }]} onClose={close} onMoved={() => router.push("/setup/sections")} /> : null}
      <Dialog open={open === "preview"} onClose={close} label="Preview">
        <h2>Preview</h2>
        {preview}
      </Dialog>
      <Dialog open={open === "details"} onClose={close} label="Details" keepWhenTyped>
        <h2>Details</h2>
        <div className="stack form-gap">
          {canUpdate ? (
            <>
              <Field label="Reference name">
                <TextInput value={values.name} maxLength={100} onChange={(event) => onChange({ name: event.target.value })} />
              </Field>
              <Field label="Description">
                <TextInput value={values.description} maxLength={1000} onChange={(event) => onChange({ description: event.target.value })} />
              </Field>
            </>
          ) : (
            <KeyValue pairs={[["Reference name", values.name], ["Description", values.description || "None"]]} />
          )}
          <p className="foot-note">{"Templates find the section by its reference name: {{> " + values.name + "}}." + (canUpdate ? " Changes here are kept when you publish." : "")}</p>
          <div className="acts end">
            <Button variant="primary" onClick={close}>Done</Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
