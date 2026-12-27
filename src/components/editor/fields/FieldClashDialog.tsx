"use client";

import { Button, Dialog } from "@/components/ui";
import { describeFieldType } from "@/lib/templates/fields/describe-field-type";
import type { DefinitionClash } from "@/lib/templates/own-fields/definition-clashes";

export interface FieldClashDialogProps {
  clashes: readonly DefinitionClash[];
  /** The text the words go into. */
  place?: "template" | "section";
  /** What goes in: a section of the library, or words that were copied. */
  coming?: "section" | "words";
  /** One question for both, asked as the text here asks it. */
  onOne: () => void;
  /** What goes in gets a field of its own. */
  onBoth: () => void;
  onClose: () => void;
}

// Asks what to do with a section of the library, or with copied words, that have a field of the same name for something else. Nothing goes in before it is answered.
export function FieldClashDialog({ clashes, place = "template", coming = "section", onOne, onBoth, onClose }: FieldClashDialogProps) {
  return (
    <Dialog open onClose={onClose} label="Two fields with one name">
      <h2>Two fields with one name</h2>
      <ul className="tpl-sec-names">
        {clashes.map(({ key, here, there }) => (
          <li key={key}>
            <b>{here.label}</b>
            {": " + describeFieldType(here) + " in this " + place + ", " + describeFieldType(there) + (coming === "words" ? " in the words you paste." : " in the section.")}
          </li>
        ))}
      </ul>
      <p className="sub">
        {coming === "words"
          ? "Ask both, and the words go in with a field of their own. Ask once, and they use the answer of this " + place + "."
          : "Ask both, and the section goes in as this template's own copy, with a field named after it. Ask once, and the section uses the answer of this template."}
      </p>
      <div className="acts end">
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={onOne}>Ask once</Button>
        <Button variant="primary" onClick={onBoth}>Ask both</Button>
      </div>
    </Dialog>
  );
}
