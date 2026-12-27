"use client";

import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { Card, Field, TextInput, TogglePill } from "@/components/ui";
import type { SelectedAgreement } from "@/components/editor/selected-agreement";
import { setAgreementPrints } from "@/components/editor/set-agreement-prints";
import { AGREEMENT_PART_LABELS } from "@/lib/templates/agreement/agreement-part-labels";
import { AGREEMENT_PRINTS_WHEN } from "@/lib/templates/agreement/agreement-prints-when";
import { blockWording } from "@/lib/templates/agreement/block-wording";
import type { AgreementPart, AgreementPrints } from "@/lib/templates/sections/agreement-attrs-schema";

const NOTES: Record<AgreementPart, string> = {
  services: "Each service of the agreement with its scope of work. Each one after the first starts a new page.",
  fees: "The fees of each company. Rows are added for its services and their charges when the letter is made.",
  companies: "One line for each company of the agreement.",
};

// The settings of the agreement block that is selected in the text: the pages of the services, or the fixed words of the fee table and of the
// companies' lines. What stands in brackets in the text comes from the agreement.
export function AgreementSettings({ editor, agreement }: { editor: Editor; agreement: SelectedAgreement }) {
  const { prints } = agreement;
  const set = (next: AgreementPrints) => editor.view.dispatch(setAgreementPrints(editor.state, agreement, next));
  const [typed, setTyped] = useState(() => blockWording(prints));
  // Something else changed the block (Undo, say): its boxes are made anew.
  const wording = JSON.stringify(typed.prints) === JSON.stringify(prints) ? typed : blockWording(prints);
  const type = (index: number, text: string) => {
    const next = blockWording(wording, { index, text });
    setTyped(next);
    set(next.prints);
  };
  return (
    <Card title={AGREEMENT_PART_LABELS[prints.part]} subtitle={NOTES[prints.part] + " " + AGREEMENT_PRINTS_WHEN}>
      {prints.part === "services" ? <TogglePill label="Start the first service on a new page too" checked={prints.newPage} onChange={(newPage) => set({ ...prints, newPage })} /> : null}
      {wording.texts.map((text, index) => (
        <Field key={index} label={"Wording " + (index + 1)}>
          <TextInput value={text} maxLength={500} onChange={(event) => type(index, event.target.value)} />
        </Field>
      ))}
    </Card>
  );
}
