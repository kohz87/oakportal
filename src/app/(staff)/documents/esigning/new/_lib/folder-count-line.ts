// The count under a SharePoint folder, in plain words: "3 folders, 2 PDFs" when every item is on screen, otherwise the total ("1,035 items"),
// with a plus when the folder was only read as far as the limit ("5,000+ items").
export function folderCountLine(entries: { kind: "folder" | "pdf" }[], total: number, more = false): string {
  if (total === 0) return "Nothing here.";
  const shown = total.toLocaleString("en-SG") + (more ? "+" : "");
  if (more || total !== entries.length) return total === 1 ? "1 item" : shown + " items";
  const folders = entries.filter((entry) => entry.kind === "folder").length;
  const pdfs = entries.length - folders;
  const parts: string[] = [];
  if (folders > 0) parts.push(folders === 1 ? "1 folder" : folders + " folders");
  if (pdfs > 0) parts.push(pdfs === 1 ? "1 PDF" : pdfs + " PDFs");
  return parts.join(", ");
}
