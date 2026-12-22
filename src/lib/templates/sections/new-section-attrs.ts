import type { SectionAttrs, SectionUse } from "./oak-node-schemas";

// The settings a section starts with.
export function newSectionAttrs(id: string, title: string, use: SectionUse): SectionAttrs {
  return { id, title, use, rule: null, numbered: false, pageBreakBefore: false, repeat: null };
}
