import JSZip from "jszip";
import { ValidationError } from "@/lib/errors";

export const DOCX_LIMITS = { entries: 2000, xmlPartBytes: 20 * 1024 * 1024, totalBytes: 100 * 1024 * 1024 } as const;

const TOO_BIG = "This Word file is too large or too complex to read safely.";

// Opens a Word file, refusing a zip bomb before anything is unpacked: at most 2,000 entries, 20 MB for any one XML part and 100 MB
// in all, judged from the sizes the zip declares. (Parts are also read with a running count, see read-zip-part.ts, so a zip that
// declares small sizes and inflates large is stopped too.) Throws a plain-English error for a file that is not a zip.
export async function openDocxZip(bytes: Uint8Array): Promise<JSZip> {
  const zip = await JSZip.loadAsync(bytes).catch(() => {
    throw new ValidationError("That file is not a Word document.");
  });
  const entries = Object.values(zip.files).filter((entry) => !entry.dir);
  if (Object.keys(zip.files).length > DOCX_LIMITS.entries) throw new ValidationError(TOO_BIG);
  let total = 0;
  for (const entry of entries) {
    const size = (entry as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize ?? 0;
    total += size;
    if (/\.(xml|rels)$/i.test(entry.name) && size > DOCX_LIMITS.xmlPartBytes) throw new ValidationError(TOO_BIG);
    if (total > DOCX_LIMITS.totalBytes) throw new ValidationError(TOO_BIG);
  }
  return zip;
}
