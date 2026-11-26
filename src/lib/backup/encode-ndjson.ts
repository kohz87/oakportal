import { backupJsonReplacer } from "./json-replacer";

// One JSON object per line, UTF-8. An empty model gives an empty file.
export function encodeNdjson(rows: readonly unknown[]): Uint8Array {
  const text = rows.map((row) => JSON.stringify(row, backupJsonReplacer) + "\n").join("");
  return new TextEncoder().encode(text);
}
