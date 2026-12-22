import { Card } from "@/components/ui/Card";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { SectionTickRow } from "../../../../generate/_components/SectionTickRow";
import { liveSectionReason } from "../_lib/live-section-reason";

export interface SectionTicksProps {
  sections: readonly SectionAttrs[];
  state: LiveState;
  onTick: (id: string, on: boolean) => void;
}

// The sections of a live document with their ticks. Text that stood outside the template's sections has no name and always prints, so it is
// not listed; a document without sections has no card.
export function SectionTicks({ sections, state, onTick }: SectionTicksProps) {
  const listed = sections.filter((section) => section.use !== "required" || section.title.trim() !== "");
  if (listed.length === 0) return null;
  return (
    <Card title="Sections" subtitle="Untick one and its text is kept for later.">
      <div>
        {listed.map((section) => {
          const now = state.sections[section.id]!;
          return <SectionTickRow key={section.id} section={section} on={now.on} reason={liveSectionReason(section, now, state)} onChange={(on) => onTick(section.id, on)} />;
        })}
      </div>
    </Card>
  );
}
