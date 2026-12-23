import { isRecord } from "@/lib/db/is-record";
import { findLookProblem } from "@/lib/templates/block-look/find-look-problem";
import { ownMarginsSchema } from "@/lib/templates/margins/page-margins-schema";
import type { TiptapMark } from "@/lib/templates/tiptap-types";
import { isLetterMark } from "./is-letter-mark";
import { pageLetterSchema } from "./page-letter";

const PROBLEM = "The document has a font or size Oakportal does not have. Choose it again.";
const MARGINS = "The page margins are not ones Oakportal can print. Set them again.";

// Why the page margins, fonts, sizes, spacing and lines of editor JSON cannot be saved, or null. Marks from before there was a list name no font, and are left as they are, as is
// anything that has not the shape of the editor: other checks see to that.
export function findLetterProblem(node: unknown): string | null {
  if (!isRecord(node)) return null;
  const { type, attrs, marks, content } = node;
  if (type === "doc" && isRecord(attrs) && attrs.page != null && !pageLetterSchema.safeParse(attrs.page).success) return PROBLEM;
  if (type === "doc" && isRecord(attrs) && attrs.margins != null && !ownMarginsSchema.safeParse(attrs.margins).success) return MARGINS;
  const isBad = (mark: unknown) => isRecord(mark) && isRecord(mark.attrs) && "fontFamily" in mark.attrs && !isLetterMark(mark as TiptapMark);
  if (Array.isArray(marks) && marks.some(isBad)) return PROBLEM;
  const look = findLookProblem(node);
  if (look) return look;
  for (const child of Array.isArray(content) ? content : []) {
    const problem = findLetterProblem(child);
    if (problem) return problem;
  }
  return null;
}
