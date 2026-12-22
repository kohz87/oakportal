import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { listRefs } from "./list-refs";
import { listSections } from "./list-sections";

// What to say after a save when references point to sections that are no longer there, or null when all is well.
export function deadRefsNote(doc: TiptapNode): string | null {
  const here = new Set(listSections(doc).map((section) => section.attrs.id));
  const dead = listRefs(doc).filter((id) => !here.has(id)).length;
  if (dead === 0) return null;
  return dead === 1
    ? "1 reference points to a section that was deleted. It is marked in the text."
    : dead + " references point to sections that were deleted. They are marked in the text.";
}
