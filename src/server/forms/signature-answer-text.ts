// A drawn signature as plain words, so base64 never reaches a page, a PDF line or a search. "Drawn signature" only for an image
// data URL; any other data: text was never a drawing and says so. Returns null for ordinary text (a typed name), which is shown as typed.
export function signatureAnswerText(value: string): string | null {
  if (/^\s*data:image\//i.test(value)) return "Drawn signature";
  if (/^\s*data:/i.test(value)) return "Signature could not be shown";
  return null;
}
