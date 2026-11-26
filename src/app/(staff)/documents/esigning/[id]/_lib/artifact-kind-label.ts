// Wording for an issued artifact kind.
const ARTIFACT_LABELS: Record<string, string> = {
  SIGNED_DOCUMENT: "Signed document",
  CERTIFICATE: "Certificate",
  DOCUMENT_WITH_CERTIFICATE: "Document with certificate",
  PACKAGE_DOCUMENTS: "Package of documents",
  PACKAGE_DOCUMENTS_WITH_CERTIFICATE: "Package with certificate",
};

export function artifactKindLabel(kind: string): string {
  return ARTIFACT_LABELS[kind] ?? kind;
}
