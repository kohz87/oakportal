import JSZip from "jszip";

const DECLARATION = '<?xml version="1.0" encoding="UTF-8"?>';
const PACKAGE = "http://schemas.openxmlformats.org/package/2006/";
const OFFICE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

// A small Word file LibreOffice can open, with any body, relationships of the document and further parts: for files nobody would make in Word.
export async function handMadeWordFile({ body = "", rels = "", parts = {} }: { body?: string; rels?: string; parts?: Record<string, string | Uint8Array> }): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file("[Content_Types].xml", `${DECLARATION}<Types xmlns="${PACKAGE}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="html" ContentType="text/html"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`);
  zip.file("_rels/.rels", `${DECLARATION}<Relationships xmlns="${PACKAGE}relationships"><Relationship Id="d" Type="${OFFICE}/officeDocument" Target="word/document.xml"/></Relationships>`);
  zip.file("word/document.xml", `${DECLARATION}<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${OFFICE}"><w:body><w:p><w:r><w:t>ZZ UX TEST</w:t></w:r></w:p>${body}<w:p/></w:body></w:document>`);
  zip.file("word/_rels/document.xml.rels", `${DECLARATION}<Relationships xmlns="${PACKAGE}relationships">${rels}</Relationships>`);
  for (const [name, content] of Object.entries(parts)) zip.file(name, content);
  return zip.generateAsync({ type: "uint8array" });
}
