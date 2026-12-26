import { bundledFonts } from "@/lib/pdf-fonts/bundled-fonts";
import { convertOakDoc, type ConvertedOakDoc } from "@/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { readOakDocMetadata } from "@/lib/templates/oak-doc/read-oak-doc-metadata";
import { readWordTemplateFileState } from "../read-word-template-file-state";

const MAX_KEPT = 300;
// By the checksum of the file, so that no file is turned into text twice. The oldest goes first.
const kept = new Map<string, ConvertedOakDoc>();

// The Word file a section's record names, as the converter of Word templates reads it. Nothing is stored. In words, why it cannot be read.
export async function readConvertedWord(contentJson: unknown): Promise<ConvertedOakDoc | string> {
  const sha = readOakDocMetadata(contentJson)?.sha256;
  const known = sha ? kept.get(sha) : undefined;
  if (known) return known;
  const file = await readWordTemplateFileState(contentJson);
  if (file.state !== "ready") return file.state === "missing" ? "Its Word file has not been brought over from Oakcloud." : "Its Word file is not the one on record.";
  let count = 0;
  // The same ids at each reading, so the same file is the same text.
  const converted = await convertOakDoc(file.bytes, () => "clause" + ++count, bundledFonts()).catch(() => null);
  if (!converted) return "Its Word file cannot be read.";
  if (kept.size >= MAX_KEPT) kept.delete(kept.keys().next().value!);
  if (sha) kept.set(sha, converted);
  return converted;
}
