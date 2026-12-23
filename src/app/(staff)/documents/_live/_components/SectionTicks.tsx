import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { SectionTickRow } from "../../generate/_components/SectionTickRow";
import { liveSectionReason } from "../_lib/live-section-reason";
import { tickableSections } from "../_lib/tickable-sections";

export interface SectionTicksProps {
  sections: readonly SectionAttrs[];
  state: LiveState;
  onTick: (id: string, on: boolean) => void;
  /** What stands at the end of a section's row. */
  beside?: (id: string) => ReactNode;
}

// The sections of a live document with their ticks. A document with nothing to tick has no card.
export function SectionTicks({ sections, state, onTick, beside }: SectionTicksProps) {
  const listed = tickableSections(sections);
  if (listed.length === 0) return null;
  return (
    <Card title="Sections" subtitle="Untick one and its text is kept for later.">
      <div className="list">
        {listed.map((section) => {
          const now = state.sections[section.id]!;
          return (
            <SectionTickRow key={section.id} section={section} on={now.on} reason={liveSectionReason(section, now, state)} onChange={(on) => onTick(section.id, on)}>
              {section.use === "required" ? null : beside?.(section.id)}
            </SectionTickRow>
          );
        })}
      </div>
    </Card>
  );
}
