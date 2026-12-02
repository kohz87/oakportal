import JSZip from "jszip";

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml"';
const DECLARATION = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

// A small Word file: a document body, optionally a header and the custom properties that define conditions.
export async function buildDocx(input: { body: string; header?: string; conditions?: string }): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file("[Content_Types].xml", DECLARATION + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>');
  zip.file("word/document.xml", DECLARATION + "<w:document " + NS + "><w:body>" + input.body + "</w:body></w:document>");
  if (input.header) zip.file("word/header1.xml", DECLARATION + "<w:hdr " + NS + ">" + input.header + "</w:hdr>");
  if (input.conditions) {
    zip.file("docProps/custom.xml", DECLARATION + '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">' + input.conditions + "</Properties>");
  }
  return zip.generateAsync({ type: "uint8array" });
}
