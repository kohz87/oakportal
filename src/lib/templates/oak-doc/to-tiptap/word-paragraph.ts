import { isTag, type Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { elementText } from "@/lib/templates/oak-doc/element-text";
import { isFontKey } from "@/lib/templates/letter/is-font-key";
import { sizeInPoints } from "@/lib/templates/letter/size-in-points";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { addNote } from "./add-note";
import type { Block, Converter, Scope } from "./convert-types";
import { joinLooks } from "./join-looks";
import { FONT_LOOK, SIZE_LOOK } from "./letter-look";
import { isWordOn } from "./is-word-on";
import { letterMarks } from "./letter-marks";
import { listRefOf } from "./list-ref-of";
import { noteShading } from "./note-shading";
import { noteTab } from "./note-tab";
import { noteWordPart } from "./note-word-part";
import { paragraphSpacing } from "./paragraph-spacing";
import { placeOf } from "./place-of";
import { runMarks } from "./run-marks";
import { TYPED_BULLET } from "./typed-bullet";
import { WORD_ALIGN } from "./word-align";
import { wordInline } from "./word-inline";

// One Word paragraph as a paragraph, heading or list line. In a table cell a page break has no meaning and is reported.
export function wordParagraph(cx: Converter, paragraph: Element, scope: Scope): Block {
  const text = elementText(paragraph).replace(/\s+/g, " ").trim();
  if (!scope.inCell) cx.place = placeOf(paragraph) ?? cx.place;
  const properties = childNamed(paragraph, "w:pPr");
  const style = cx.styles.get(childNamed(properties, "w:pStyle")?.attribs["w:val"] ?? "");
  const outline = childNamed(properties, "w:outlineLvl")?.attribs["w:val"];
  const heading = outline && Number(outline) < 9 ? Math.min(3, Number(outline) + 1) : (style?.heading ?? null);
  // A paragraph that names no style is set in the file's ordinary one, capitals included.
  const isLook = (mark: string) => mark.startsWith(FONT_LOOK) || mark.startsWith(SIZE_LOOK);
  const plain = cx.styles.get(cx.defaults?.plain ?? "");
  const under = joinLooks(cx.defaults?.look ?? new Set(), new Set(style ? [] : plain?.marks));
  const { spacing, known } = paragraphSpacing(cx, properties, style ?? plain, scope.inCell);
  if (text !== "") (scope.inCell ? cx.cellSpacings : cx.spacings).push(known ? spacing : null);
  // A heading's own look, but for its font and size, is the house style's; other styles give the text their bold, italic and so on.
  const inline = wordInline(cx, paragraph.children, scope, joinLooks(under, new Set([...(style?.marks ?? [])].filter((mark) => !heading || mark === "caps" || isLook(mark)))));
  const { nodes } = inline;
  let list = text === "" && heading ? null : listRefOf(cx, properties, style, heading !== null);
  const first = nodes[0];
  if (!list && !heading && first?.type === "text" && TYPED_BULLET.test(first.text ?? "") && text.length > 1) {
    first.text = first.text!.replace(TYPED_BULLET, "");
    if (first.text === "") nodes.shift();
    list = { list: null, ordered: false, level: 0, number: 0 };
  } else if (inline.tabAfterBullet) noteTab(cx);
  const section = childNamed(properties, "w:sectPr");
  if (section) noteWordPart(cx, section);
  const breakBefore = inline.breakBefore || isWordOn(childNamed(properties, "w:pageBreakBefore"));
  const breakAfter = inline.breakAfter || (section !== undefined && childNamed(section, "w:type")?.attribs["w:val"] !== "continuous");
  if (scope.inCell && (breakBefore || breakAfter)) addNote(cx, "missing", "page-break", "A page break inside a table is gone.");
  const align = WORD_ALIGN[childNamed(properties, "w:jc")?.attribs["w:val"] ?? ""];
  const attrs = { ...(heading ? { level: heading } : {}), ...(align ? { textAlign: align } : {}) };
  const node: TiptapNode = { type: heading ? "heading" : "paragraph", ...(Object.keys(attrs).length > 0 ? { attrs } : {}), ...(nodes.length > 0 ? { content: nodes } : {}) };
  const mark = letterMarks(cx, text === "" ? runMarks(childNamed(properties, "w:rPr"), joinLooks(under, new Set([...(style?.marks ?? [])].filter(isLook)))) : new Set())[0]?.attrs;
  cx.formats.set(node, { spacing, known, style: childNamed(properties, "w:pStyle")?.attribs["w:val"] ?? "", mark: { font: isFontKey(mark?.fontFamily) ? mark.fontFamily : null, pt: sizeInPoints(mark?.fontSize as string | null) }, place: cx.place });
  noteShading(cx, childNamed(properties, "w:shd"));
  if (paragraph.children.filter(isTag).some((child) => child.name === "w:framePr") || childNamed(properties, "w:framePr")) addNote(cx, "changed", "frame", "Text in a frame of its own prints in the run of the text.");
  return { node, rule: scope.rule, repeat: scope.repeat, list, breakBefore: breakBefore && !scope.inCell, breakAfter: breakAfter && !scope.inCell, place: cx.place };
}
