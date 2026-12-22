import JSZip from "jszip";
import { escapeXmlText } from "@/lib/templates/oak-doc/escape-xml-text";
import type { OakDocCondition } from "@/lib/templates/oak-doc/oak-doc-types";

const DECLARATION = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS =
  'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"';

// Pieces of made-up Word files for the converter's tests, in the shapes Oakcloud writes them.
export function wordSample() {
  let id = 100;
  const sdt = (properties: string, content: string) => "<w:sdt><w:sdtPr>" + properties + '<w:id w:val="' + String(id++) + '"/></w:sdtPr><w:sdtContent>' + content + "</w:sdtContent></w:sdt>";
  const run = (text: string, format = "") => "<w:r>" + (format ? "<w:rPr>" + format + "</w:rPr>" : "") + '<w:t xml:space="preserve">' + escapeXmlText(text) + "</w:t></w:r>";
  const paragraph = (content: string, format = "") => "<w:p>" + (format ? "<w:pPr>" + format + "</w:pPr>" : "") + content + "</w:p>";
  const row = (cells: string[], format = "") => "<w:tr>" + (format ? "<w:trPr>" + format + "</w:trPr>" : "") + cells.map((cell) => (cell.startsWith("<w:tc") ? cell : "<w:tc>" + cell + "</w:tc>")).join("") + "</w:tr>";

  return {
    run,
    p: paragraph,
    text: (text: string, format = "") => paragraph(run(text), format),
    field: (tag: string, title = "Field", format = "", extra = "") => sdt('<w:alias w:val="' + escapeXmlText(title) + '"/><w:tag w:val="' + escapeXmlText(tag) + '"/>' + extra, run("Sample", format)),
    control: (tag: string, content: string, extra = "") => sdt('<w:tag w:val="' + escapeXmlText(tag) + '"/>' + extra, content),
    when: (name: string, content: string) => sdt('<w:tag w:val="oakdoc.condition.' + name + '"/>', content),
    repeat: (tag: string, content: string) => sdt('<w:tag w:val="' + tag + '"/><w15:repeatingSection/>', sdt("<w15:repeatingSectionItem/>", content)),
    row,
    table: (rows: string[], borders = true) => "<w:tbl><w:tblPr>" + (borders ? '<w:tblBorders><w:top w:val="single"/></w:tblBorders>' : '<w:tblBorders><w:top w:val="nil"/><w:insideH w:val="nil"/></w:tblBorders>') + "</w:tblPr>" + rows.join("") + "</w:tbl>",
    // A whole file. parts are added as they are, by name.
    file: async (body: string, conditions: Record<string, OakDocCondition> = {}, parts: Record<string, string> = {}): Promise<Uint8Array> => {
      const zip = new JSZip();
      zip.file("[Content_Types].xml", DECLARATION + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>');
      zip.file("word/document.xml", DECLARATION + "<w:document " + NS + "><w:body>" + body + "</w:body></w:document>");
      for (const [name, xml] of Object.entries(parts)) zip.file(name, DECLARATION + xml.replace("NS", NS));
      const properties = Object.entries(conditions).map(([name, condition]) => '<property name="OakDoc.Condition.' + name + '"><vt:lpwstr>' + escapeXmlText(JSON.stringify({ schemaVersion: 1, ...condition })) + "</vt:lpwstr></property>");
      if (properties.length > 0) zip.file("docProps/custom.xml", DECLARATION + '<Properties xmlns:vt="x">' + properties.join("") + "</Properties>");
      return zip.generateAsync({ type: "uint8array" });
    },
  };
}
