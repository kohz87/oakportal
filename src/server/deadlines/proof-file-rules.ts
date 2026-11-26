// What a proof file may be: a document, spreadsheet, image or plain text, up to 20 MB. Checked on the server, not only in the browser.
export const PROOF_MAX_BYTES = 20 * 1024 * 1024;
export const PROOF_EXTENSIONS = ["pdf", "png", "jpg", "jpeg", "webp", "gif", "txt", "csv", "docx", "xlsx", "eml"] as const;

// True when the file name ends in one of the allowed extensions (an HTML or SVG file is never proof).
export function isAllowedProofName(name: string): boolean {
  const dot = name.lastIndexOf(".");
  if (dot < 0) return false;
  return (PROOF_EXTENSIONS as readonly string[]).includes(name.slice(dot + 1).toLowerCase());
}
