
// How a document's source reads on screen.
export function sourceLabel(kind: string): string {
  if (kind === "VAULT") return "Document vault";
  if (kind === "GENERATED") return "Generated";
  if (kind === "UPLOAD") return "Upload";
  return "SharePoint";
}
