// The number of non-empty lines in an NDJSON entry.
export function countNdjsonRows(bytes: Uint8Array): number {
  const text = new TextDecoder().decode(bytes);
  return text.split("\n").filter((line) => line.trim() !== "").length;
}
