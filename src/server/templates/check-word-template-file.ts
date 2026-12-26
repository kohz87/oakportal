import { WORD_FILE_CACHE_MS, wordFileCache } from "./word-file-cache";
import { readWordTemplateFileState, type WordTemplateFileState } from "./read-word-template-file-state";

// What is known of a Word template's file, for lists. The checksum is checked, but a good result is remembered for
// ten minutes. Generation always re-reads and re-checks the file itself.
export async function checkWordTemplateFile(contentJson: unknown, key: string): Promise<WordTemplateFileState["state"]> {
  const cached = wordFileCache.get(key);
  if (cached && Date.now() - cached.at < WORD_FILE_CACHE_MS && cached.state === "ready") return "ready";
  const { state } = await readWordTemplateFileState(contentJson);
  wordFileCache.set(key, { state, at: Date.now() });
  return state;
}
