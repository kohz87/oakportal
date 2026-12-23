import type { SectionDecision } from "@/lib/templates/sections/decide-sections";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { sectionLabel } from "@/lib/templates/sections/section-label";

// What is special about one company's document, for its line under the batch's ticks: "With Nominee director (rule). Without Auditor."
export function companyDifference(sections: readonly { attrs: SectionAttrs }[], decisions: readonly SectionDecision[]): string {
  const parts = decisions.flatMap((decision) => {
    const section = sections.find(({ attrs }) => attrs.id === decision.id);
    if (!section || (decision.by !== "person" && decision.by !== "rule")) return [];
    return [(decision.on ? "With " : "Without ") + sectionLabel(section.attrs.title) + (decision.by !== "rule" ? "." : decision.hidden ? " (decided by a contact you can't see)." : " (rule).")];
  });
  return parts.length > 0 ? parts.join(" ") : "Same as the batch.";
}
