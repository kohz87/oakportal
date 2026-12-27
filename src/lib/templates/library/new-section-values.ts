import type { SectionRepeat, SectionUse } from "@/lib/templates/sections/oak-node-schemas";

// For whom a section of signature blocks is: one for each of them, or a single block that is nobody's yet.
export type SignedBy = Extract<SectionRepeat, "directors" | "shareholders" | "officers" | "signers" | "authorisedRepresentatives"> | "nobody";

// What the form of a new section asks for. category: its kind, as it is stored. signs: only for a section of signature blocks. repeat: for whom the words of another one print; a template only.
export type NewSectionValues = { name: string; category: string; wording: string; use: SectionUse; signs?: SignedBy; repeat?: SectionRepeat };
