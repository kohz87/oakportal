import { elementText } from "./element-text";
import { findDescendants } from "./find-descendants";
import { openDocxZip } from "./open-docx-zip";
import { parseWordXml } from "./parse-word-xml";
import { readDocxParts } from "./read-docx-parts";
import { readZipPart } from "./read-zip-part";
import { sdtPropertyVal } from "./sdt-property-val";

// What a Word file says: the text of every tagged content control, by tag, and all of its text, one line a paragraph.
export async function readFieldTexts(bytes: Uint8Array): Promise<{ fields: Map<string, string[]>; text: string }> {
  const zip = await openDocxZip(bytes);
  const fields = new Map<string, string[]>();
  const lines: string[] = [];
  for (const name of readDocxParts(zip)) {
    const { doc } = parseWordXml((await readZipPart(zip, name)) ?? "");
    for (const sdt of findDescendants(doc, "w:sdt")) {
      const tag = sdtPropertyVal(sdt, "tag");
      if (tag) fields.set(tag, [...(fields.get(tag) ?? []), elementText(sdt).trim()]);
    }
    for (const paragraph of findDescendants(doc, "w:p")) lines.push(elementText(paragraph));
  }
  return { fields, text: lines.join("\n") };
}
