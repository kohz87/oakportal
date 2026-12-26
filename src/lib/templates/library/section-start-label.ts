import type { SectionUse } from "@/lib/templates/sections/oak-node-schemas";

const LABELS: Record<SectionUse, string> = { required: "Always on", on: "On", off: "Off" };

// How a section starts in a template, in words.
export function sectionStartLabel(use: SectionUse): string {
  return LABELS[use];
}
