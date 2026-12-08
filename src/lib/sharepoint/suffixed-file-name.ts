// "Deed.pdf" for attempt 1, "Deed (2).pdf" for attempt 2 and so on: a name clash never replaces the file already there.
export function suffixedFileName(fileName: string, attempt: number): string {
  if (attempt <= 1) return fileName;
  const dot = fileName.lastIndexOf(".");
  const hasExtension = dot > 0 && fileName.length - dot <= 10;
  const stem = hasExtension ? fileName.slice(0, dot) : fileName;
  return stem + " (" + attempt + ")" + (hasExtension ? fileName.slice(dot) : "");
}
