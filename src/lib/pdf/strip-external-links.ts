import JSZip from "jszip";
import { openDocxZip } from "@/lib/templates/oak-doc/open-docx-zip";
import { readZipPart } from "@/lib/templates/oak-doc/read-zip-part";

const RELATIONSHIP = /<Relationship\b[^>]*\bTargetMode=["']External["'][^>]*\/?>(?:<\/Relationship>)?/gi;

// A copy of the Word file with its outside links to pictures, embedded objects, templates and frames removed (web links stay), so
// LibreOffice never goes to the network while it makes the PDF. Returns the bytes unchanged when there is nothing to remove.
export async function stripExternalLinks(docx: Uint8Array): Promise<Uint8Array> {
  const zip = await openDocxZip(docx).catch(() => null);
  if (!zip) return docx;
  let changed = false;
  for (const name of Object.keys(zip.files).filter((entry) => /\.rels$/i.test(entry))) {
    const text = await readZipPart(zip, name);
    if (text === undefined) continue;
    const cleaned = text.replace(RELATIONSHIP, (relationship) => (/Type=["'][^"']*\/hyperlink["']/i.test(relationship) ? relationship : ""));
    if (cleaned !== text) {
      zip.file(name, cleaned);
      changed = true;
    }
  }
  return changed ? (zip as JSZip).generateAsync({ type: "uint8array", compression: "DEFLATE" }) : docx;
}
