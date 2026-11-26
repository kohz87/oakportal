export interface ResolvedSource {
  fileName: string;
  bytes: Uint8Array;
  vaultDocumentId: string | null;
  generatedDocumentId: string | null;
}
