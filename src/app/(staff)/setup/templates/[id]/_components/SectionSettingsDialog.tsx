"use client";

import { useState, type FormEvent } from "react";
import { StartChoice } from "@/components/sections/StartChoice";
import { Button, Dialog, Field, SelectInput, TextInput, TogglePill } from "@/components/ui";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { headingNote } from "@/lib/templates/library/heading-note";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import { splitHeading } from "@/lib/templates/library/split-heading";
import { personRule } from "@/lib/templates/repeats/person-rule";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { SectionRepeatFields } from "./SectionRepeatFields";
import { SectionRuleFields } from "./SectionRuleFields";

export interface SectionSettingsDialogProps {
  /** Its settings, with those of what stands under its heading. */
  attrs: SectionAttrs;
  /** Its text, all of it. */
  blocks: readonly TiptapNode[];
  doc: TiptapNode;
  specs: readonly FieldSpec[];
  onSave: (now: SectionAttrs) => void;
  onClose: () => void;
}

const KINDS = [SECTION_KINDS.ordinary, SECTION_KINDS.resolution].map(({ category, label }) => ({ value: category as string, label }));

// The settings of one section of a template. What few sections need, a rule that turns it on and the look of its number, is under More. Nothing changes until Save, which is one step for Undo.
export function SectionSettingsDialog({ attrs, blocks, doc, specs, onSave, onClose }: SectionSettingsDialogProps) {
  const [now, setNow] = useState(attrs);
  const [asked, setAsked] = useState(false);
  const [more, setMore] = useState(wholeRule(attrs) !== null);
  const set = (changes: Partial<SectionAttrs>) => setNow({ ...now, ...changes });
  const [heading] = useState(() => splitHeading(blocks, attrs.title).header ?? "");
  // One that is always on has none, and a section has one rule at the most.
  const hasRule = now.use !== "required" && personRule(now) === null;
  const isNameless = now.title.trim() === "";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setAsked(true);
    if (isNameless) return;
    onSave(now);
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
        <SectionRepeatFields attrs={now} hasHeading={now.numbered && heading !== ""} onChange={set} />
        {/* A section that is always on has no rule that turns it on. One that says for whom it prints stays. */}
        <StartChoice value={now.use} onChange={(use) => set(use === "required" ? { use, rule: personRule(now) } : { use })} />
        <TogglePill label="Start on a new page" checked={now.pageBreakBefore} onChange={(pageBreakBefore) => set({ pageBreakBefore })} />
        {hasRule || now.numbered ? (
          <button type="button" className="secs-link" aria-expanded={more} onClick={() => setMore(!more)}>
            {more ? "Less" : "More"}
          </button>
        ) : null}
        {more ? (
          <>
            {hasRule ? <SectionRuleFields rule={now.rule} doc={doc} specs={specs} onChange={(rule) => set({ rule })} /> : null}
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
