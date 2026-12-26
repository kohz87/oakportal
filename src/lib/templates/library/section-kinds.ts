// The three kinds of a section and the stored category each is kept as: the one place that says how they go together. short is for the filter above the list.
export const SECTION_KINDS = {
  ordinary: { category: "OTHER", label: "Ordinary", short: "Ordinary" },
  resolution: { category: "RESOLUTION", label: "Numbered resolution", short: "Numbered" },
  scope: { category: "AGREEMENT", label: "Scope of work", short: "Scope" },
} as const;

export type SectionKind = keyof typeof SECTION_KINDS;
export type SectionCategory = (typeof SECTION_KINDS)[SectionKind]["category"];
