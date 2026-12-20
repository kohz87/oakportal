// Tags typed in one export box: commas separate them, blanks are dropped.
export function splitExportTags(text: string): string[] {
  return text
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag !== "");
}
