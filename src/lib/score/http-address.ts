// The address in the text when it is a readable http or https address, otherwise null.
export function httpAddress(text: string | undefined): URL | null {
  if (!text?.trim()) return null;
  try {
    const url = new URL(text.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}
