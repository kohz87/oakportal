const KIND_BY_MIME: Record<string, string> = { "application/pdf": "PDF", "image/png": "PNG", "image/jpeg": "JPEG" };

// What the viewer and Split treat a file as. The stored file's own type decides; the document's type is only a label
// that can be anything (a signed package, a certificate), so a PDF filed under such a label would not be shown or split.
// The viewer button and the split action both use this, so they always agree.
export function vaultFileKind(documentType: string, mimeType: string | null | undefined): string {
  return (mimeType ? KIND_BY_MIME[mimeType.toLowerCase()] : undefined) ?? documentType;
}
