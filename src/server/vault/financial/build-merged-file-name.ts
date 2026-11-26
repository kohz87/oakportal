// Name of a merged document: the first file's name without its extension, plus " merged.pdf", at most 255 characters.
export function buildMergedFileName(firstName: string): string {
  const stem = firstName.replace(/\.[^./\\]+$/, "").replace(/[\\/:*?"<>|]/g, "_").trim() || "Document";
  return (stem + " merged.pdf").slice(0, 255);
}
