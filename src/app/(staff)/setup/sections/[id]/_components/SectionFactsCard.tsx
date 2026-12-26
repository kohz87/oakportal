import { KeyValue } from "@/components/ui";
import { kindOfCategory } from "@/lib/templates/library/kind-of-category";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import { sectionStartLabel } from "@/lib/templates/library/section-start-label";
import { REPEAT_LABELS } from "@/lib/templates/repeats/repeat-labels";
import type { SectionValues } from "../_lib/section-values";

// What is set about a section, to read: of one that is still a Word file, and for a person who may only look.
export function SectionFactsCard({ values: { category, settings }, note }: { values: SectionValues; note?: string }) {
  return (
    <section className="card tpl-lib-card">
      <h2>Settings</h2>
      <KeyValue
        pairs={[
          ["Kind", SECTION_KINDS[kindOfCategory(category)].label],
          ["Starts as", sectionStartLabel(settings.use)],
          ...(settings.pageBreakBefore ? ([["Page", "Starts on a new page"]] as const) : []),
          ...(settings.repeat ? ([["Printed for", REPEAT_LABELS[settings.repeat]]] as const) : []),
        ]}
      />
      {note ? <p className="foot-note">{note}</p> : null}
    </section>
  );
}
