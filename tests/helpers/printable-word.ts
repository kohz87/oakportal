import JSZip from "jszip";
import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";
import { wordSample } from "./word-sample";

const DECLARATION = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const RELATIONS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/";
const MAIN = "application/vnd.openxmlformats-officedocument.wordprocessingml.";
const PARTS = ["styles", "settings", "numbering"];
export const ARIAL_10 = '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="20"/></w:rPr></w:rPrDefault><w:pPrDefault/></w:docDefaults>';

// A made-up Word file that is whole enough for LibreOffice to print: A4, Arial 10 pt, margins of an inch unless margins says otherwise (top, right, bottom and left, in twentieths of a point), in the way of the Word version given (12, 14 or 15); addsSpaces: the space under a paragraph and the one above the next are added up.
export async function printableWord(body: string, { styles = "", compat = 15, addsSpaces = false, numbering, conditions = {}, margins = [1440, 1440, 1440, 1440] }: { margins?: readonly number[]; styles?: string; compat?: number; addsSpaces?: boolean; numbering?: string; conditions?: Record<string, OakDocCondition> } = {}): Promise<Uint8Array> {
  const pageOf = ([top, right, bottom, left]: readonly number[]) => '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="' + top + '" w:right="' + right + '" w:bottom="' + bottom + '" w:left="' + left + '" w:header="708" w:footer="708"/></w:sectPr>';
  const settings = '<w:settings NS><w:compat>' + (addsSpaces ? "<w:doNotUseHTMLParagraphAutoSpacing/>" : "") + '<w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="' + compat + '"/></w:compat></w:settings>';
  const parts = { "word/styles.xml": "<w:styles NS>" + ARIAL_10 + styles + "</w:styles>", "word/settings.xml": settings, ...(numbering ? { "word/numbering.xml": "<w:numbering NS>" + numbering + "</w:numbering>" } : {}) };
  const zip = await JSZip.loadAsync(await wordSample().file(body + pageOf(margins), conditions, parts));
  const own = PARTS.filter((name) => zip.file("word/" + name + ".xml"));
  const relation = (id: string, type: string, target: string) => '<Relationship Id="' + id + '" Type="' + RELATIONS + type + '" Target="' + target + '"/>';
  const relations = (inside: string) => DECLARATION + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + inside + "</Relationships>";
  const override = (name: string, type: string) => '<Override PartName="/word/' + name + '.xml" ContentType="' + MAIN + type + '+xml"/>';
  zip.file(
    "[Content_Types].xml",
    DECLARATION + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' + override("document", "document.main") + own.map((name) => override(name, name)).join("") + "</Types>",
  );
  zip.file("_rels/.rels", relations(relation("rId1", "officeDocument", "word/document.xml")));
  zip.file("word/_rels/document.xml.rels", relations(own.map((name, index) => relation("rId" + (index + 1), name, name + ".xml")).join("")));
  return zip.generateAsync({ type: "uint8array" });
}
