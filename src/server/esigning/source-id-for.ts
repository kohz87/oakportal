// The id of the thing an envelope document was made from: the vault document, the generated document, the uploaded
// file or the SharePoint item. The wizard uses it to show where a copy came from when a draft is reopened.
export function sourceIdFor(doc: {
  sourceKind: string;
  vaultDocumentId: string | null;
  generatedDocumentId: string | null;
  storedFileId: string | null;
  sharePointItemId: string | null;
}): string | null {
  if (doc.sourceKind === "VAULT") return doc.vaultDocumentId;
  if (doc.sourceKind === "GENERATED") return doc.generatedDocumentId;
  if (doc.sourceKind === "UPLOAD") return doc.storedFileId;
  return doc.sharePointItemId;
}
