import type { WordTemplateFileState } from "./read-word-template-file-state";

// What the last check of each Word template file found, so lists need not read every file each time. Keyed by storage key and checksum
// (a replaced file has a new key). Entries expire after ten minutes, and a generation that finds the file wrong forgets its entry.
export const wordFileCache = new Map<string, { state: WordTemplateFileState["state"]; at: number }>();
export const WORD_FILE_CACHE_MS = 10 * 60 * 1000;
