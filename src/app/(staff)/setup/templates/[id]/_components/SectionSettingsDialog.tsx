"use client";

import { useState, type FormEvent } from "react";
import { StartChoice } from "@/components/sections/StartChoice";
import { Button, Dialog, Field, SelectInput, TextInput, TogglePill } from "@/components/ui";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { headingNote } from "@/lib/templates/library/heading-note";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import { splitHeading } from "@/lib/templates/library/split-heading";
import { personRule } from "@/lib/templates/repeats/person-rule";
import { listSections } from "@/lib/templates/sections/list-sections";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { SectionRepeatFields } from "./SectionRepeatFields";
import { SectionRuleFields } from "./SectionRuleFields";

export interface SectionSettingsDialogProps {
  attrs: SectionAttrs;
  doc: TiptapNode;
  specs: readonly FieldSpec[];
  onSave: (changes: Partial<Omit<SectionAttrs, "id">>) => void;
  onClose: () => void;
}

const KINDS = [SECTION_KINDS.ordinary, SECTION_KINDS.resolution].map(({ category, label }) => ({ value: category as string, label }));

// The settings of one section of a template. What few sections need, a rule and printing it for each person, is under More. Nothing changes until Save, which is one step for Undo.
export function SectionSettingsDialog({ attrs, doc, specs, onSave, onClose }: SectionSettingsDialogProps) {
  const [now, setNow] = useState(attrs);
  const [asked, setAsked] = useState(false);
  const [more, setMore] = useState(attrs.rule !== null || attrs.repeat !== null);
  const set = (changes: Partial<SectionAttrs>) => setNow({ ...now, ...changes });
  const [heading] = useState(() => splitHeading(listSections(doc).find((one) => one.attrs.id === attrs.id)?.content ?? [], attrs.title).header ?? "");
  const isNameless = now.title.trim() === "";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAsked(true);
    if (isNameless) return;
    const { id: _id, ...changes } = now;
    void _id;
    onSave(changes);
  };
  return (
    <Dialog open onClose={onClose} label="Section settings">
      <h2>Section settings</h2>
      <form onSubmit={submit} className="stack form-gap" noValidate>
        <Field label="Name">
          <TextInput value={now.title} maxLength={200} aria-invalid={asked && isNameless} onChange={(event) => set({ title: event.target.value })} />
          {now.numbered ? <span className="foot-note">{headingNote(now.title, heading)}</span> : null}
        </Field>
        <Field label="Kind">
          <SelectInput
            value={(now.numbered ? SECTION_KINDS.resolution : SECTION_KINDS.ordinary).category}
            options={KINDS}
            onChange={(event) => {
              const numbered = event.target.value === SECTION_KINDS.resolution.category;
              set({ numbered, numberStop: numbered ? true : null });
            }}
          />
        </Field>
        {/* A section that is always on has no rule that turns it on. One that says for whom it prints stays. */}
        <StartChoice value={now.use} onChange={(use) => set(use === "required" ? { use, rule: personRule(now) } : { use })} />
        <TogglePill label="Start on a new page" checked={now.pageBreakBefore} onChange={(pageBreakBefore) => set({ pageBreakBefore })} />
        <button type="button" className="secs-link" aria-expanded={more} onClick={() => setMore(!more)}>
          {more ? "Less" : "More"}
        </button>
        {more ? (
          <>
            {now.use === "required" || personRule(now) ? null : <SectionRuleFields rule={now.rule} doc={doc} specs={specs} onChange={(rule) => set({ rule })} />}
            <SectionRepeatFields attrs={now} onChange={set} />
            {now.numbered ? <TogglePill label="Full stop after the number" checked={now.numberStop === true} onChange={(on) => set({ numberStop: on || null })} /> : null}
          </>
        ) : null}
        {asked && isNameless ? <p role="alert" className="form-error">Give the section a name.</p> : null}
        <div className="acts end">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">Save</Button>
        </div>
      </form>
    </Dialog>
  );
}
