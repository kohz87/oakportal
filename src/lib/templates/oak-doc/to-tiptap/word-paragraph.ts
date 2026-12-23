import { isTag, type Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { elementText } from "@/lib/templates/oak-doc/element-text";
import { isFontKey } from "@/lib/templates/letter/is-font-key";
import { sizeInPoints } from "@/lib/templates/letter/size-in-points";
import { OAK_TAB } from "@/lib/templates/tabs/tab-html";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { addNote } from "./add-note";
import type { Block, Converter, ListPlace, Scope } from "./convert-types";
import { joinLooks } from "./join-looks";
import { FONT_LOOK, SIZE_LOOK } from "./letter-look";
import { isWordOn } from "./is-word-on";
import { letterMarks } from "./letter-marks";
import { listFormOf } from "./list-form-of";
import { listLevelOf } from "./list-level-of";
import { listMarkOf } from "./list-mark-of";
import { listRefOf } from "./list-ref-of";
import { noteWordPart } from "./note-word-part";
import { paragraphSpacing } from "./paragraph-spacing";
import { placeOf } from "./place-of";
import { runMarks } from "./run-marks";
import { TYPED_BULLET } from "./typed-bullet";
import { WORD_ALIGN } from "./word-align";
import { wordInline } from "./word-inline";

// How many signs the longest number of a kind has that a list is likely to come to.
const LONGEST: Readonly<Record<string, number>> = { decimal: 2, lowerRoman: 5, upperRoman: 5 };

// One Word paragraph as a paragraph, heading or list line. In a table cell a page break has no meaning and is reported.
export function wordParagraph(cx: Converter, paragraph: Element, scope: Scope): Block {
  const text = elementText(paragraph).replace(/\s+/g, " ").trim();
  if (!scope.inCell) cx.place = placeOf(paragraph) ?? cx.place;
  const properties = childNamed(paragraph, "w:pPr");
  const style = cx.styles.get(childNamed(properties, "w:pStyle")?.attribs["w:val"] ?? "");
  const outline = childNamed(properties, "w:outlineLvl")?.attribs["w:val"];
  const outlined = outline ? (Number(outline) < 9 ? Math.min(3, Number(outline) + 1) : null) : (style?.heading ?? null);
  // A paragraph that names no style is set in the file's ordinary one, capitals included.
  const isLook = (mark: string) => mark.startsWith(FONT_LOOK) || mark.startsWith(SIZE_LOOK);
  const plain = cx.styles.get(cx.defaults?.plain ?? "");
  const under = joinLooks(cx.defaults?.look ?? new Set(), new Set(style ? [] : plain?.marks));
  const numbered = listLevelOf(cx, properties, style);
  const { spacing, known } = paragraphSpacing(cx, properties, style ?? plain, scope.inCell, numbered?.pattern?.properties, numbered?.direct);
  if (text !== "") (scope.inCell ? cx.cellSpacings : cx.spacings).push(known ? spacing : null);
  const inline = wordInline(cx, paragraph.children, scope, joinLooks(under, new Set(style?.marks ?? [])));
  // Oakportal prints a heading in bold. One Word prints otherwise is a paragraph here, which looks the same; without styles in the file nobody knows, and it is a heading.
  const words = inline.nodes.filter((one) => one.type === "text" && one.text!.trim() !== "");
  const isBold = (one: TiptapNode) => one.marks?.some((mark) => mark.type === "bold") ?? false;
  const heading = outlined !== null && cx.defaults && !(words.length > 0 && words.every(isBold)) ? null : outlined;
  if (heading) for (const one of inline.nodes) one.marks = one.marks?.filter((mark) => mark.type !== "bold");
  for (const one of inline.nodes) if (one.marks?.length === 0) delete one.marks;
  const { nodes } = inline;
  let list = text === "" && heading ? null : listRefOf(cx, properties, style, heading !== null);
  const form = list?.ordered && numbered?.pattern ? listFormOf(numbered.pattern, numbered.level) : null;
  const isUsual = form?.numbers === "decimal" && form.around === "stop";
  let listed: ListPlace | undefined = list && numbered?.pattern ? { after: numbered.pattern.after, align: numbered.pattern.align, mark: list.ordered ? null : listMarkOf(numbered.pattern.text), ...(form && !isUsual ? { form } : {}), signs: numbered.pattern.text.replace(/%\d/g, "0".repeat(LONGEST[numbered.pattern.format] ?? 1)).length } : undefined;
  const [first, second] = nodes;
  const bullet = first?.type === "text" ? (TYPED_BULLET.exec(first.text ?? "")?.[0] ?? null) : null;
  // A bullet typed before words that all start at one place is that of a list. Any other stays as it was typed, so that its lines break as they did.
  const hangs = bullet === first?.text && second?.type === OAK_TAB && spacing.first < 0;
  if (!list && !heading && bullet !== null && text.length > 1 && (hangs || !cx.defaults)) {
    first!.text = first!.text!.replace(TYPED_BULLET, "");
    if (first!.text === "") nodes.shift();
    if (nodes[0]?.type === OAK_TAB) nodes.shift();
    list = { list: null, ordered: false, level: 0, number: 0 };
    listed = { after: "tab", align: "left", mark: listMarkOf(bullet), signs: 1 };
  }
  const section = childNamed(properties, "w:sectPr");
  if (section) noteWordPart(cx, section);
  const breakBefore = inline.breakBefore || isWordOn(childNamed(properties, "w:pageBreakBefore"));
  const breakAfter = inline.breakAfter || (section !== undefined && childNamed(section, "w:type")?.attribs["w:val"] !== "continuous");
  if (scope.inCell && (breakBefore || breakAfter)) addNote(cx, "missing", "page-break", "A page break inside a table is gone.");
  const align = WORD_ALIGN[spacing.align];
  const attrs = { ...(heading ? { level: heading } : {}), ...(align ? { textAlign: align } : {}) };
  const node: TiptapNode = { type: heading ? "heading" : "paragraph", ...(Object.keys(attrs).length > 0 ? { attrs } : {}), ...(nodes.length > 0 ? { content: nodes } : {}) };
  const mark = letterMarks(cx, text === "" ? runMarks(childNamed(properties, "w:rPr"), joinLooks(under, new Set([...(style?.marks ?? [])].filter(isLook)))) : new Set())[0]?.attrs;
  cx.formats.set(node, { spacing, known, style: childNamed(properties, "w:pStyle")?.attribs["w:val"] ?? "", mark: { font: isFontKey(mark?.fontFamily) ? mark.fontFamily : null, pt: sizeInPoints(mark?.fontSize as string | null) }, place: cx.place, ...(listed ? { listed } : {}) });
  if (paragraph.children.filter(isTag).some((child) => child.name === "w:framePr") || childNamed(properties, "w:framePr")) addNote(cx, "changed", "frame", "Text in a frame of its own prints in the run of the text.");
  return { node, rule: scope.rule, repeat: scope.repeat, list, breakBefore: breakBefore && !scope.inCell, breakAfter: breakAfter && !scope.inCell, place: cx.place };
}
