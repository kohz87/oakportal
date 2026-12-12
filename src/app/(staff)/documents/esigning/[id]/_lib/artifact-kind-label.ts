// Wording for an issued artifact kind.
const ARTIFACT_LABELS: Record<string, string> = {
  SIGNED_DOCUMENT: "Signed",
  CERTIFICATE: "Certificate of completion",
  DOCUMENT_WITH_CERTIFICATE: "Signed with certificate",
  PACKAGE_DOCUMENTS: "All signed documents in one PDF",
  PACKAGE_DOCUMENTS_WITH_CERTIFICATE: "All signed documents and certificate in one PDF",
};

export function artifactKindLabel(kind: string): string {
  return ARTIFACT_LABELS[kind] ?? kind;
}
