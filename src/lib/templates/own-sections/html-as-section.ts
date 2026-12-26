import { DomUtils, parseDocument } from "htmlparser2";
import { blockText } from "@/lib/templates/block-text";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { OAK_SECTION } from "@/lib/templates/sections/oak-section-name";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { htmlToBlockNodes } from "./html-to-block-nodes";

// Things without words that a page would lose unseen.
const UNREADABLE = "img, svg, canvas, picture, video, audio, object, embed, iframe, input, textarea, select, math".split(", ");
const UNPRINTED = ["script", "style", "title", "head", "template"];

// The text of a template that was only ever stored as HTML as one section of its own, always on as it always printed. Its words are compared before and after: null when one of them, or a picture,
// would be lost, or when the editor can't hold it. Null for a blank text too.
export function htmlAsSection(html: string): TiptapNode | null {
  if (isBlankHtml(html)) return null;
  const letters = (text: string) => text.replace(/\s+/g, "");
  const page = parseDocument(html);
  if (DomUtils.findOne((node) => UNREADABLE.includes(node.name), page.children, true)) return null;
  for (const node of DomUtils.findAll((one) => UNPRINTED.includes(one.name), page.children)) DomUtils.removeElement(node);
  const content = htmlToBlockNodes(page.children);
  const doc: TiptapNode = { type: "doc", content: [{ type: OAK_SECTION, attrs: newSectionAttrs("text_1", "Main text", "required"), content }] };
  if (letters(blockText(doc)) !== letters(DomUtils.textContent(page)) || findTemplateDocProblem(doc)) return null;
  return doc;
}
