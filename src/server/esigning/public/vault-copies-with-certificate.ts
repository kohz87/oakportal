import type { IssuedForMail } from "./completion-files";
import type { VaultCopyInput } from "./file-vault-copies";

// The signed copies to file in the vault: each one is replaced by its combined file (signed copy with the certificate appended) when there
// is one. A copy without a combined file is kept as the plain signed copy and its document id is listed, so the caller can log it.
// Pure: returns new objects and does not change its inputs.
export function vaultCopiesWithCertificate(
  signed: VaultCopyInput[],
  issued: IssuedForMail["documents"],
): { copies: VaultCopyInput[]; withoutCertificate: string[] } {
  const withoutCertificate: string[] = [];
  const copies = signed.map((copy) => {
    const combined = issued.find((doc) => doc.documentId === copy.documentId)?.combined;
    if (!combined) {
      withoutCertificate.push(copy.documentId);
      return { ...copy };
    }
    return { ...copy, storedFileId: combined.storedFileId };
  });
  return { copies, withoutCertificate };
}
