import { findLetterProblem } from "@/lib/templates/letter/find-letter-problem";
import { definitionsProblem } from "@/lib/templates/own-fields/definitions-problem";
import { findUnknownNode } from "@/lib/templates/sections/find-unknown-node";
import { holdsOakNode } from "@/lib/templates/sections/holds-oak-node";
import { sectionedDocSchema } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { holdsSectionNode } from "./holds-section-node";

// Why the wording of a library section cannot be saved, or null. It may have signature blocks, but no section, no link to one and no agreement: those belong to one
// template. Wording without any of Oakportal's own blocks is only looked at for its fonts, so everything that could be saved before still can.
export function findLibraryDocProblem(doc: TiptapNode): string | null {
  if (holdsSectionNode(doc)) return "A section of the library can't hold another section, a link to one or an agreement.";
  const letter = findLetterProblem(doc) ?? definitionsProblem(doc);
  if (letter || !holdsOakNode(doc)) return letter;
  const parsed = sectionedDocSchema.safeParse(doc);
  return parsed.success ? findUnknownNode(doc) : (parsed.error.issues[0]?.message ?? "This section is not valid.");
}
