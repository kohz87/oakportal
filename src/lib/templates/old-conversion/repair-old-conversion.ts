import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { listLetterMarks } from "@/lib/templates/letter/list-letter-marks";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import { isResolutionSection } from "@/lib/templates/resolutions/is-resolution-section";
import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { repairDateParts } from "./repair-date-parts";
import { repairResolutionLetters } from "./repair-resolution-letters";

// The text of a template, or of a draft made from one, without two mistakes of the first conversions from Word: a date in parts ("this X day of X, X") that printed whole three times,
// and resolutions in Oakportal's font on a page that has another. What has neither comes back as the same object. Read this way wherever a template is opened or used; it is stored
// the next time somebody saves it. A finalised document is never read through it.
export function repairOldConversion<T>(doc: T): T {
  if (!isTiptapNode(doc)) return doc;
  const page = pageLetterOf(doc);
  const walk = (node: TiptapNode): TiptapNode => {
    const isResolution = page !== null && isSectionNode(node) && (node.attrs.repeat === "resolutions" || isResolutionSection(node.attrs.id));
    const own = isResolution ? repairResolutionLetters(node, page) : node;
    if (!own.content) return own;
    const content = repairDateParts(own.content).map(walk);
    // A number of the first conversions had no full stop, which the Word file prints.
    const attrs = isResolution && JSON.stringify(own) !== JSON.stringify(node) ? { attrs: { ...own.attrs, numberStop: true } } : {};
    return { ...own, ...attrs, content };
  };
  const text = walk(doc);
  // A resolution's number follows its heading again (letter-rule.ts), unless somebody chose letters elsewhere in a text of before that could be done.
  const outside = { ...doc, content: (doc.content ?? []).filter((node) => !isSectionNode(node) || !(node.attrs.repeat === "resolutions" || isResolutionSection(node.attrs.id))) };
  const unmarked = listLetterMarks(doc).length > 0 && listLetterMarks(outside).length === 0 && doc.attrs?.letter == null;
  const repaired = unmarked && JSON.stringify(text) !== JSON.stringify(doc) ? { ...text, attrs: { ...text.attrs, letter: "now" } } : text;
  return JSON.stringify(repaired) === JSON.stringify(doc) ? doc : (repaired as T);
}
