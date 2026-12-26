import type { SectionUse } from "@/lib/templates/sections/oak-node-schemas";

// What the form of a new section asks for. category: its kind, as it is stored.
export type NewSectionValues = { name: string; category: string; wording: string; use: SectionUse };
