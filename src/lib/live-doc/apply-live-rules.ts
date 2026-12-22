import { decideSections } from "@/lib/templates/sections/decide-sections";
import type { LiveDocument } from "./live-document";
import { liveSectionNodes } from "./live-section-nodes";
import { toggleSection } from "./toggle-section";

export type MovedSection = { id: string; title: string; on: boolean };

// Decides the sections again after a value changed, and says which ones moved. A person's tick, for this document or its batch, stays.
export function applyLiveRules(live: LiveDocument): { live: LiveDocument; moved: MovedSection[] } {
  const { sections, fields } = live.state;
  const nodes = liveSectionNodes(live);
  const ticks = (by: string) => Object.fromEntries(Object.entries(sections).flatMap(([id, one]) => (one.by === by ? [[id, one.on]] : [])));
  const values = Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.value]));
  const moved: MovedSection[] = [];
  let next = live;
  const decisions = decideSections(nodes, { person: ticks("person"), batch: ticks("batch"), values });
  // Those that come on first, so that switching off never meets a text with only one section left when another is coming.
  for (const decision of [...decisions].sort((a, b) => Number(b.on) - Number(a.on))) {
    if (decision.by !== "rule" && decision.by !== "default") continue;
    const { id, on, by } = decision;
    next = toggleSection(next, id, on, by);
    const title = nodes.find((node) => node.attrs.id === id)!.attrs.title;
    if (next.state.sections[id]!.on !== sections[id]!.on) moved.push({ id, title, on });
  }
  return { live: next, moved };
}
