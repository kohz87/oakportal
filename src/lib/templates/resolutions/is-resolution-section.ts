// Whether a section of a document is part of one of its resolutions, made from the document's list and not from the template (compose-resolutions.ts). Its id says so.
export function isResolutionSection(id: string): boolean {
  return /^res\d*-/.test(id);
}
