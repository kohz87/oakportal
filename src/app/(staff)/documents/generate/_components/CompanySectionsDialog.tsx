"use client";

import { Button, Dialog } from "@/components/ui";
import type { SectionDecision } from "@/lib/templates/sections/decide-sections";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { sectionReason } from "../_lib/section-reason";
import { SectionTickRow } from "./SectionTickRow";

export interface CompanySectionsDialogProps {
  companyName: string;
  templateName: string;
  sections: readonly { attrs: SectionAttrs }[];
  decisions: readonly SectionDecision[];
  labelOf: (key: string) => string;
  onTick: (sectionId: string, on: boolean) => void;
  onReset: () => void;
  onClose: () => void;
}

// One company's own ticks for one template. Each change counts at once, so there is nothing to save.
export function CompanySectionsDialog({ companyName, templateName, sections, decisions, labelOf, onTick, onReset, onClose }: CompanySectionsDialogProps) {
  return (
    <Dialog open onClose={onClose} label={"Sections for " + companyName} keepWhenTyped>
      <h2>{companyName}</h2>
      <p>{templateName + ". Changes here are for this company only."}</p>
      <div className="list">
        {sections.map(({ attrs }) => {
          const decision = decisions.find(({ id }) => id === attrs.id);
          return decision ? <SectionTickRow key={attrs.id} section={attrs} on={decision.on} reason={sectionReason(attrs, decision, labelOf)} onChange={(on) => onTick(attrs.id, on)} /> : null;
        })}
      </div>
      <div className="acts end">
        {decisions.some(({ by }) => by === "person") ? <Button onClick={onReset}>Same as the batch again</Button> : null}
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      </div>
    </Dialog>
  );
}
