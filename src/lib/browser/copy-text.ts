import { copyWithTextarea } from "./copy-with-textarea";

// Copies text to the clipboard. The async Clipboard API exists only in a secure context (HTTPS or localhost), so on a plain-HTTP
// LAN address it is missing; then the textarea route (copy-with-textarea.ts) does the job. Returns false when neither works.
export async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the textarea route (permission refused or page not focused).
    }
  }
  return copyWithTextarea(text);
}
