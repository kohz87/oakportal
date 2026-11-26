// PDFs and images open in the browser; Word and Excel files are downloaded instead.
const INLINE_MIME_TYPES = new Set(["application/pdf", "image/png", "image/jpeg"]);

export function isInlineMime(mimeType: string): boolean {
  return INLINE_MIME_TYPES.has(mimeType);
}
