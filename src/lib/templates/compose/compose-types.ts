import type { FieldSpec } from "@/lib/templates/fields/field-spec";

// One part of a template that can be picked for a new one: a section, the text between sections, or a whole template without sections.
export type ComposePiece = {
  // Its place among the parts of the template's stored text (listPieces), which only means something with the template's version.
  index: number;
  title: string;
  // The start of its text, with fields by name.
  preview: string;
  // The label of the standard clause it consists of, or null.
  clause: string | null;
  // The labels of the standard clauses that stay linked inside an own copy of it.
  holds: string[];
  // Why it cannot be picked, or null.
  problem: string | null;
  // Why it cannot be made a standard clause, or null. Always null for one that is a clause already.
  shareProblem: string | null;
  // The sections its text refers to: their place in the same template (null when the section was deleted) and name.
  refs: { index: number | null; title: string }[];
  // The questions it asks a person, as its template asks them.
  fields: FieldSpec[];
};

export type ComposeSource = {
  id: string;
  name: string;
  version: number;
  // A Word template has no parts to pick until it is converted.
  word: boolean;
  // False for a template that is switched off, such as a converted one nobody has checked. A template made from it starts off too.
  active: boolean;
  pieces: ComposePiece[];
};

// "own": the new template gets the wording itself. "linked": it names a standard clause; a section that is not one yet is made one, and its
// own template then uses the clause too.
export const COMPOSE_MODES = ["own", "linked"] as const;
export type ComposeMode = (typeof COMPOSE_MODES)[number];

export type ComposePick = { templateId: string; piece: number; mode: ComposeMode };
