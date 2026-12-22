import { isText, type Element } from "domhandler";
import { childNamed } from "@/lib/templates/oak-doc/child-named";
import { decodeXmlText } from "@/lib/templates/oak-doc/decode-xml-text";
import { addNote } from "./add-note";
import type { Converter } from "./convert-types";

// Parts that print nothing, or only say how text looks.
const SILENT = new Set([
  "w:pPr", "w:rPr", "w:tblPr", "w:tblGrid", "w:trPr", "w:tcPr", "w:tblPrEx", "w:sdtPr", "w:sdtEndPr", "w:customXmlPr", "w:smartTagPr",
  "w:bookmarkStart", "w:bookmarkEnd", "w:proofErr", "w:permStart", "w:permEnd", "w:lastRenderedPageBreak", "w:softHyphen",
  "w:commentRangeStart", "w:commentRangeEnd", "w:annotationRef", "w:moveFromRangeStart", "w:moveFromRangeEnd", "w:moveToRangeStart",
  "w:moveToRangeEnd", "w:footnoteRef", "w:endnoteRef",
]);
const WRAPPERS = new Set(["w:smartTag", "w:customXml", "w:bdo", "w:dir"]);
const FIELD_CODES: Record<string, string> = { TOC: "The table of contents", PAGE: "The page number", NUMPAGES: "The number of pages", REF: "A reference to another place", PAGEREF: "A page reference", DATE: "Word's own date", TIME: "Word's own time" };

// Says in the report what the editor cannot hold of a Word element that is not plain text. True when its contents are to be read: a wrapper,
// or an insertion that was never accepted (Word prints it).
export function noteWordPart(cx: Converter, element: Element): boolean {
  const { name } = element;
  if (SILENT.has(name)) return false;
  if (WRAPPERS.has(name)) return true;
  if (name === "w:ins" || name === "w:moveTo" || name === "w:del" || name === "w:moveFrom") {
    addNote(cx, "changed", "tracked-change", "A tracked change is settled as Word prints it: insertions kept, deletions left out.");
    return name === "w:ins" || name === "w:moveTo";
  }
  if (name === "w:fldSimple" || name === "w:instrText") {
    const code = (name === "w:fldSimple" ? decodeXmlText(element.attribs["w:instr"] ?? "") : element.children.filter(isText).map((text) => text.data).join("")).trim().split(/\s+/)[0]?.toUpperCase() ?? "";
    if (code && code !== "HYPERLINK") addNote(cx, "missing", "word-code", (FIELD_CODES[code] ?? "Something Word works out by itself") + " no longer updates by itself. What the file showed is kept as text.");
    return name === "w:fldSimple";
  }
  if (name === "w:fldChar") return false;
  if (["w:drawing", "w:pict", "w:object", "mc:AlternateContent"].includes(name)) addNote(cx, "missing", "picture", "A picture, shape or text box was left out, with any text in it.");
  else if (name === "w:footnoteReference" || name === "w:endnoteReference") addNote(cx, "missing", "footnote", "A footnote or endnote was left out.");
  else if (name === "w:commentReference") addNote(cx, "missing", "comment", "A comment was left out.");
  else if (name === "w:sectPr") {
    const columns = childNamed(element, "w:cols");
    if (Number(columns?.attribs["w:num"]) > 1) addNote(cx, "missing", "columns", "Text in columns prints in one column.");
    if (childNamed(element, "w:pgSz")?.attribs["w:orient"] === "landscape") addNote(cx, "missing", "landscape", "Sideways pages print upright.");
  } else if (name === "w:br") addNote(cx, "missing", "columns", "A column break was left out.");
  else if (name === "w:sym") addNote(cx, "missing", "symbol", "A symbol from a symbol font was left out. Type it again.");
  else addNote(cx, "missing", "word-part", "Something only Word can show was left out.");
  return false;
}
