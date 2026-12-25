import { ValidationError } from "@/lib/errors";
import { decodeXmlPart } from "@/lib/templates/oak-doc/decode-xml-part";
import { escapeXmlText } from "@/lib/templates/oak-doc/escape-xml-text";
import { openDocxZip } from "@/lib/templates/oak-doc/open-docx-zip";
import { readRelationships } from "@/lib/templates/oak-doc/read-relationships";
import { readZipBytes } from "@/lib/templates/oak-doc/read-zip-bytes";
import { refuseEmbeddedPages } from "@/lib/templates/oak-doc/refuse-embedded-pages";
import { isSafeRelationship } from "./is-safe-relationship";

// The copy of a Word file that LibreOffice gets: packed again here, so it holds just what was checked, with only web links and the inside parts
// Word makes. Outside pictures, objects, templates and frames are left out, so LibreOffice does not go to the network or the disk for them.
// Throws a plain-English error for something that is not a Word file, or has a page embedded in it.
export async function safeWordCopy(docx: Uint8Array): Promise<Uint8Array> {
  const zip = await openDocxZip(docx);
  // LibreOffice picks its reader by what is in the zip: one that also holds an OpenDocument text, or does not say it is a Word file, would be read as something nobody checked.
  const disguised = Object.keys(zip.files).some((name) => /^(mimetype|content\.xml)$/i.test(name));
  if (disguised || !zip.file("[Content_Types].xml") || !zip.file("word/document.xml")) throw new ValidationError("That is not a Word document.");
  await refuseEmbeddedPages(zip);
  const quoted = (value: string) => escapeXmlText(value).replace(/"/g, "&quot;");
  for (const name of Object.keys(zip.files).filter((entry) => /\.rels$/i.test(entry))) {
    const kept = readRelationships(decodeXmlPart((await readZipBytes(zip, name)) ?? new Uint8Array())).filter(isSafeRelationship);
    const rows = kept.map((one) => `<Relationship Id="${quoted(one.id)}" Type="${quoted(one.fullType)}" Target="${quoted(one.target)}"${one.external ? ' TargetMode="External"' : ""}/>`);
    zip.file(name, '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + rows.join("") + "</Relationships>");
  }
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}
