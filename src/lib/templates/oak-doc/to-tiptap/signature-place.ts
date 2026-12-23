import { isTag, type Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { sdtPropertyVal } from "@/lib/templates/oak-doc/sdt-property-val";
import { unwrapSdt } from "@/lib/templates/oak-doc/unwrap-sdt";
import type { SignaturePlace } from "@/lib/templates/sections/oak-node-schemas";
import type { Block, Converter, Scope } from "./convert-types";
import { signLineParagraph } from "./sign-line-paragraph";
import { signaturePurposeOf } from "./signature-purpose-of";
import { wordParagraph } from "./word-paragraph";

// How high a line of text is for its size, near enough for the size of a box to sign in.
const LINE = 1.2;

// Where the line to sign on stands when a Word signature marker is a paragraph of its own: the paragraph itself, set as it is there, as long as its line. A marker that shows nothing, as in the row of a table, stays blank, and the
// height of that row is the room to sign. Null for any other marker.
export function signaturePlace(cx: Converter, marker: Element, scope: Scope): { place: SignaturePlace; block: Block } | null {
  const paragraph = signLineParagraph(marker);
  if (!paragraph) return null;
  for (const one of findDescendants(paragraph, "w:sdt")) if (signaturePurposeOf(sdtPropertyVal(one, "tag"))) unwrapSdt(one);
  // Its line says nothing of how the text around it is set.
  const own = { ...cx, spacings: [], cellSpacings: [] };
  const block = wordParagraph(own, paragraph, scope);
  cx.place = own.place;
  const line = block.node;
  line.type = "paragraph";
  delete line.attrs?.level;
  const { mark } = cx.formats.get(line)!;
  const isBlank = !line.content?.some((one) => one.text?.includes("_"));
  if (isBlank) line.content = [{ type: "text", text: "\u00a0", ...(mark.font || mark.pt ? { marks: [{ type: "textStyle", attrs: { fontFamily: mark.font, fontSize: mark.pt === null ? null : mark.pt + "pt" } }] } : {}) }];
  let row = paragraph.parent;
  while (row && isTag(row) && row.name !== "w:tr") row = row.parent;
  const height = row && isTag(row) ? Number(childNamed(childNamed(row, "w:trPr"), "w:trHeight")?.attribs["w:val"] ?? 0) / 20 : 0;
  return { block, place: { line, above: 0, below: isBlank ? Math.min(100, Math.max(0, Math.floor(height - (mark.pt ?? 11) * LINE))) : 0 } };
}
