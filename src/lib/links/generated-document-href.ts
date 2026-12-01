/** The page of one generated document (an agreement's engagement letter). */
export function generatedDocumentHref(documentId: string): string {
  return "/documents/generated/" + encodeURIComponent(documentId);
}
