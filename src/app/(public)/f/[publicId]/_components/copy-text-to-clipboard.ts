// Puts text on the clipboard. Resolves true when it did; false when the clipboard is missing or refused (the caller then
// selects the link so the person can copy it by hand).
export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator === "undefined" || !navigator.clipboard) return false;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
