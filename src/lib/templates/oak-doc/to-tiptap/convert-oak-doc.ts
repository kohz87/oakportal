import type { Element } from "domhandler";
import { ValidationError } from "@/lib/errors";
import { EMPTY_DETAILS_HIDDEN } from "@/lib/templates/empty-details/hides-empty-details";
import { fieldLabel } from "@/lib/labels/field-label";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { elementText } from "@/lib/templates/oak-doc/element-text";
import { findDescendants } from "@/lib/templates/oak-doc/find-descendants";
import { moveEdgeText } from "@/lib/templates/oak-doc/move-edge-text";
import { openDocxZip } from "@/lib/templates/oak-doc/open-docx-zip";
import { parseWordXml } from "@/lib/templates/oak-doc/parse-word-xml";
import { pruneDeletedFields } from "@/lib/templates/oak-doc/prune-deleted-fields";
import { readConditionDefinitions } from "@/lib/templates/oak-doc/read-condition-definitions";
import { readDocxParts } from "@/lib/templates/oak-doc/read-docx-parts";
import { readZipPart } from "@/lib/templates/oak-doc/read-zip-part";
import { sdtPropertyVal } from "@/lib/templates/oak-doc/sdt-property-val";
import { FONT_KEYS, type FontKey } from "@/lib/templates/letter/document-fonts";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { addNote } from "./add-note";
import type { ConversionNote, ConvertedField } from "./conversion-report-schema";
import type { Converter } from "./convert-types";
import { convertedKey } from "./converted-key";
import { groupSections } from "./group-sections";
import { noteMissingFonts } from "./note-missing-fonts";
import { personFieldBase } from "./person-field-base";
import { readWordCompat } from "./read-word-compat";
import { readWordDefaults } from "./read-word-defaults";
import { readWordLinks } from "./read-word-links";
import { readWordNumbering } from "./read-word-numbering";
import { readWordStyles } from "./read-word-styles";
import { readWordTableStyles } from "./read-word-table-styles";
import { sameCondition } from "./same-condition";
import { settleLetter } from "./settle-letter";
import { settleLooks } from "./settle-looks";
import { wordBlocks } from "./word-blocks";
import { wordPage, type WordPage } from "./word-page";
import { wordTextWidth } from "./word-text-width";

const DOCUMENT = "word/document.xml";

// repeats: the Word list (tag) each repeated section is for, by section id.
export type ConvertedOakDoc = { doc: TiptapNode; pageSize: WordPage["pageSize"]; fields: ConvertedField[]; notes: ConversionNote[]; repeats: Record<string, string> };

// A Word template as an Oakportal template: its text with fields, sections and lists, and what needs a person's eye. The file is only read.
// It is first tidied the way filling it does, so what Word would never print is not carried. Every tagged control ends up in the new
// template (fields, sections) or in the notes. bundled: the fonts whose files are on this server. Throws a plain-English error for a file that is not Word, or is too large or too deep.
export async function convertOakDoc(bytes: Uint8Array, makeId: () => string, bundled: readonly FontKey[] = FONT_KEYS): Promise<ConvertedOakDoc> {
  const zip = await openDocxZip(bytes);
  const main = await readZipPart(zip, DOCUMENT);
  if (main === undefined) throw new ValidationError("That file is not a Word document.");
  const part = (name: string) => readZipPart(zip, name);
  const stylesXml = await part("word/styles.xml");
  const defaults = readWordDefaults(stylesXml, await part("word/theme/theme1.xml"));
  const cx: Converter = {
    definitions: readConditionDefinitions(await part("docProps/custom.xml")),
    styles: readWordStyles(stylesXml, defaults?.spacing),
    defaults,
    spacings: [],
    cellSpacings: [],
    formats: new Map(),
    ...readWordCompat(await part("word/settings.xml")),
    textWidth: 0,
    tableStyles: readWordTableStyles(stylesXml),
    tableStyle: "",
    numbering: readWordNumbering(await part("word/numbering.xml")),
    links: readWordLinks(await part("word/_rels/document.xml.rels")),
    notes: [],
    accounted: new Set(),
    entered: [],
    fields: new Map(),
    counters: new Map(),
    restarted: new Set(),
    tables: 0,
    cuts: 0,
    repeats: 0,
    place: "",
  };
  const { doc } = parseWordXml(main);
  cx.textWidth = wordTextWidth(doc);
  const { pageSize, margins } = wordPage(cx, doc);
  const tagged = findDescendants(doc, "w:sdt").filter((sdt) => sdtPropertyVal(sdt, "tag") !== "");
  pruneDeletedFields(doc);
  moveEdgeText(doc);
  const named = (tag: string) => "“" + ruleFieldLabel(convertedKey(tag)) + "”";
  cx.place = "Somewhere in the text";
  for (const sdt of tagged.filter((one) => one.parent === null)) {
    cx.accounted.add(sdt);
    addNote(cx, "changed", "emptied-field", "The field " + named(sdtPropertyVal(sdt, "tag")) + " was emptied in Word and prints nothing there. It was left out.", sdtPropertyVal(sdt, "tag"));
  }
  const body: Element | undefined = childNamed(childNamed(doc, "w:document"), "w:body");
  const blocks = wordBlocks(cx, body?.children ?? [], { rule: null, repeat: null, inCell: false });
  for (const { tag, rule, repeat, place } of cx.entered) {
    if (blocks.some((block) => (rule ? sameCondition(block.rule, rule) : block.repeat?.id === repeat))) continue;
    cx.place = place;
    addNote(cx, "changed", "empty-control", (rule ? "A condition" : "A repeating list") + " here has nothing left in it, so it was left out.", tag);
  }
  const { content, repeats } = groupSections(cx, blocks, makeId);
  const page = settleLetter(cx, content);
  settleLooks(cx, content, page);
  noteMissingFonts(cx, page, content, bundled);
  cx.place = "Somewhere in the text";
  for (const sdt of tagged.filter((one) => !cx.accounted.has(one))) {
    const tag = sdtPropertyVal(sdt, "tag");
    addNote(cx, "missing", "lost-control", "The field " + named(tag) + " stands where it could not be read (a text box, perhaps, or inside another field).", tag);
  }
  const fields = [...cx.fields.values()];
  for (const base of new Set(fields.flatMap((field) => personFieldBase(field)?.base ?? []))) {
    if (!fields.some((field) => field.key === base + ".name")) addNote(cx, "changed", "person-no-name", "The text gives details of “" + fieldLabel(base + ".name") + "” but not the name, so nobody is picked. Each detail is a question of its own.");
  }
  for (const name of readDocxParts(zip).filter((one) => one !== DOCUMENT)) {
    const other = parseWordXml((await part(name)) ?? "").doc;
    const text = findDescendants(other, "w:p").map(elementText).join(" ").replace(/\s+/g, " ").trim();
    const pictures = ["w:drawing", "w:pict"].some((kind) => findDescendants(other, kind).length > 0);
    cx.place = name.includes("header") ? "The page header" : "The page footer";
    if (text || pictures) addNote(cx, "missing", "header-footer", "Its " + (text ? "text (“" + text.slice(0, 200).replace(/[\uD800-\uDBFF]$/, "") + "”)" : "picture") + " was left out. New documents use the workspace letterhead.");
    for (const sdt of findDescendants(other, "w:sdt")) {
      const tag = sdtPropertyVal(sdt, "tag");
      if (tag) addNote(cx, "missing", "header-field", "The field " + named(tag) + " was left out with it.", tag);
    }
  }
  return { doc: { type: "doc", attrs: { ...(page ? { page } : {}), margins, emptyDetails: EMPTY_DETAILS_HIDDEN }, content: content.length > 0 ? content : [{ type: "paragraph" }] }, pageSize, fields, notes: cx.notes, repeats };
}
