import type { Element, ParentNode } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { ownMarginsSchema } from "@/lib/templates/margins/page-margins-schema";
import type { PageMargins } from "@/lib/templates/template-page-css";
import { addNote } from "./add-note";
import type { Converter } from "./convert-types";

const PAPER = { A4: [11906, 16838], LETTER: [12240, 15840] } as const;
// Paper told a little differently by another program is still that paper: half a millimetre, in twentieths of a point.
const NEAR = 30;

export type WordPage = { pageSize: keyof typeof PAPER; margins: PageMargins };

// The paper and margins of a Word document: those of its last section, or Word's own. A document has one page setting in Oakportal, so what another section has of its own is reported, as is
// anything else about the page that would print differently.
export function wordPage(cx: Converter, doc: ParentNode): WordPage {
  const sections: (Element | undefined)[] = findDescendants(doc, "w:sectPr");
  cx.place = "The page";
  const number = (value: string | undefined, otherwise: number) => (Number.isFinite(Number(value ?? otherwise)) ? Number(value ?? otherwise) : otherwise);
  const read = (section: Element | undefined) => {
    const own = childNamed(section, "w:pgMar")?.attribs ?? {};
    const size = childNamed(section, "w:pgSz")?.attribs ?? {};
    const side = (name: string) => Math.abs(number(own["w:" + name], 1440));
    const gutter = number(own["w:gutter"], 0);
    const mm = (twips: number) => Math.round((twips / 1440) * 2540) / 100;
    return { margins: { top: mm(side("top")), right: mm(side("right")), bottom: mm(side("bottom")), left: mm(side("left") + gutter) }, size: [number(size["w:w"], PAPER.A4[0]), number(size["w:h"], PAPER.A4[1])] as const };
  };
  const pages = sections.length > 0 ? sections.map(read) : [read(undefined)];
  const last = pages.at(-1)!;
  if (pages.some((page) => JSON.stringify(page) !== JSON.stringify(last))) addNote(cx, "changed", "page-setup", "Parts of this file have page margins or paper of their own. All pages have those of the last part now.");
  for (const section of sections) {
    const grid = childNamed(section, "w:docGrid")?.attribs["w:type"];
    if (grid !== undefined && grid !== "default") addNote(cx, "changed", "page-setup", "Word sets the lines of this file on a grid. They follow the spacing of their paragraph now.");
    if (childNamed(section, "w:pgBorders")) addNote(cx, "changed", "page-setup", "The lines around the page are gone.");
    if (!["top", undefined].includes(childNamed(section, "w:vAlign")?.attribs["w:val"])) addNote(cx, "changed", "page-setup", "Text that stood in the middle or at the foot of its page starts at the top now.");
  }
  const pageSize = (Object.keys(PAPER) as (keyof typeof PAPER)[]).find((name) => PAPER[name].every((twips, index) => Math.abs(twips - last.size[index]!) <= NEAR));
  if (!pageSize && childNamed(sections.at(-1), "w:pgSz")?.attribs["w:orient"] !== "landscape") addNote(cx, "changed", "page-setup", "The paper of this file is neither A4 nor US Letter. It prints on A4 now.");
  const margins = ownMarginsSchema.safeParse(last.margins).data;
  if (!margins) addNote(cx, "changed", "page-setup", "The page margins of this file are wider than Oakportal has. They are at most 100 mm now.");
  const within = (mm: number) => Math.min(100, mm);
  return { pageSize: pageSize ?? "A4", margins: margins ?? { top: within(last.margins.top), right: within(last.margins.right), bottom: within(last.margins.bottom), left: within(last.margins.left) } };
}
