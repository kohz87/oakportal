import { Card } from "@/components/ui/Card";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { ToggleRow } from "../../esigning/new/_components/ToggleRow";
import { liveSectionReason } from "../_lib/live-section-reason";
import { tickableSections } from "../_lib/tickable-sections";

export interface LiveSectionsProps {
  sections: readonly SectionAttrs[];
  state: LiveState;
  onSwitch: (id: string, on: boolean) => void;
}

// The sections of a live document, each with its switch. A required one is on and cannot be changed. A document with nothing to switch has no card.
export function LiveSections({ sections, state, onSwitch }: LiveSectionsProps) {
  const listed = tickableSections(sections);
  if (listed.length === 0) return null;
  return (
    <Card title="Sections" subtitle="Switch one off and its text is kept for later.">
      <div className="live-switches live-sections">
        {listed.map((section) => {
          const now = state.sections[section.id]!;
          return (
            <div key={section.id} className="live-switch">
              <ToggleRow label={sectionLabel(section.title)} detail={liveSectionReason(section, now, state) || undefined} checked={now.on} disabled={section.use === "required"} onChange={(on) => onSwitch(section.id, on)} />
            </div>
          );
        })}
      </div>
    </Card>
  );
}
