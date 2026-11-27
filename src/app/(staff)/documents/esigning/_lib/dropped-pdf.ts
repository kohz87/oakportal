// The first PDF in a drop or a file pick, or null when there is none.
export function droppedPdf(files: FileList | null | undefined): File | null {
  const file = files?.[0];
  if (!file) return null;
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  return isPdf ? file : null;
}
