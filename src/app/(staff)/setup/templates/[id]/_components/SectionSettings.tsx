"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/react";
import type { PartialOption } from "@/components/editor/PartialMenu";
import { movePiece } from "@/components/editor/move-piece";
import type { PieceRange } from "@/components/editor/piece-ranges";
import { removePiece } from "@/components/editor/remove-piece";
import { setSectionAttrs } from "@/components/editor/set-section-attrs";
import { wrapPiece } from "@/components/editor/wrap-piece";
import { Button, ConfirmDialog, Field, SegmentedControl, TextInput, TogglePill } from "@/components/ui";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { personRule } from "@/lib/templates/repeats/person-rule";
import { listRefs } from "@/lib/templates/sections/list-refs";
import type { SectionAttrs, SectionUse } from "@/lib/templates/sections/oak-node-schemas";
import { sectionClause } from "@/lib/templates/sections/section-clause";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { ClauseNote } from "./ClauseNote";
import { SectionRepeatFields } from "./SectionRepeatFields";
import { SectionRuleFields } from "./SectionRuleFields";

export interface SectionSettingsProps {
  editor: Editor;
  piece: PieceRange;
  first: boolean;
  last: boolean;
  specs: readonly FieldSpec[];
  partials: readonly PartialOption[];
}

const USES = [
  { value: "required", label: "Required" },
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
];
const USE_NOTES: Record<SectionUse, string> = {
  required: "Always there. It can't be unticked.",
  on: "Ticked to begin with.",
  off: "Not ticked to begin with.",
};

// The settings of the section the cursor is in. Every change goes into the document in the editor, so it is saved with the text and can be undone.
export function SectionSettings({ editor, piece, first, last, specs, partials }: SectionSettingsProps) {
  const [removing, setRemoving] = useState(false);
  const { attrs } = piece;
  if (!attrs) {
    return (
      <section className="card">
        <p className="foot-note">This text is outside the sections, so it is always there.</p>
        <div className="acts">
          <Button onClick={() => editor.view.dispatch(wrapPiece(editor.state, piece))}>Make it a section</Button>
        </div>
      </section>
    );
  }
  const set = (changes: Partial<Omit<SectionAttrs, "id">>) => editor.view.dispatch(setSectionAttrs(editor.state, piece, changes));
  const move = (by: -1 | 1) => {
    const tr = movePiece(editor.state, piece, by);
    if (tr) editor.view.dispatch(tr);
  };
  const doc = editor.getJSON() as TiptapNode;
  const clause = sectionClause(editor.state.doc.nodeAt(piece.from)!.toJSON() as TiptapNode);
  const pointing = listRefs(doc).filter((id) => id === attrs.id).length;
  return (
    <section className="card" aria-label={"Settings of " + sectionLabel(attrs.title)}>
      <Field label="Section name">
        <TextInput value={attrs.title} maxLength={200} onChange={(event) => set({ title: event.target.value })} />
      </Field>
      {clause !== null ? <ClauseNote key={attrs.id} editor={editor} sectionId={attrs.id} clause={clause} label={partials.find((one) => one.name === clause)?.label ?? clause} /> : null}
      <div className="field">
        <span>Used in a document</span>
        <SegmentedControl
          compact
          label="Used in a document"
          items={USES}
          value={attrs.use}
          // A required section is always there, so no rule turns it on. One that says for whom it prints stays.
          onChange={(use) => set(use === "required" ? { use, rule: personRule(attrs) } : { use: use as SectionUse })}
        />
        <span className="foot-note">{USE_NOTES[attrs.use]}</span>
      </div>
      {attrs.use === "required" || personRule(attrs) ? null : <SectionRuleFields key={attrs.id} rule={attrs.rule} doc={doc} specs={specs} onChange={(rule) => set({ rule })} />}
      <SectionRepeatFields attrs={attrs} onChange={set} />
      <TogglePill
        label="Number this section"
        description="Its heading gets the next number. Numbered lists in it count 1.1, 1.2, then (a)."
        checked={attrs.numbered}
        onChange={(numbered) => set({ numbered })}
      />
      {attrs.numbered ? <TogglePill label="Full stop after the number" description="Its heading shows “1.” instead of “1”." checked={attrs.numberStop === true} onChange={(on) => set({ numberStop: on || null })} /> : null}
      <TogglePill label="Start on a new page" checked={attrs.pageBreakBefore} onChange={(pageBreakBefore) => set({ pageBreakBefore })} />
      <div className="acts">
        <Button icon="arrowUp" disabled={first} onClick={() => move(-1)}>
          Up
        </Button>
        <Button icon="arrowDown" disabled={last} onClick={() => move(1)}>
          Down
        </Button>
        <Button variant="ghost" onClick={() => setRemoving(true)}>
          Remove
        </Button>
      </div>
      <ConfirmDialog
        open={removing}
        title={"Remove “" + sectionLabel(attrs.title) + "”?"}
        confirmLabel="Remove section"
        danger
        onCancel={() => setRemoving(false)}
        onConfirm={() => {
          setRemoving(false);
          editor.view.dispatch(removePiece(editor.state, piece));
        }}
      >
        <p>Its text goes too. Nothing is stored until you save the template.</p>
        {pointing > 0 ? <p>{pointing === 1 ? "1 reference points to it and will show as deleted." : pointing + " references point to it and will show as deleted."}</p> : null}
      </ConfirmDialog>
    </section>
  );
}
