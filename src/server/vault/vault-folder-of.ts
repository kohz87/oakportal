import type { DocumentCategory } from "@/generated/prisma/enums";
import { CATEGORY_FOLDER, SCREENING_TYPE_PATTERN, SIGNED_DOCUMENT_TYPES, VAULT_OTHER_FOLDER, type VaultFolderKey } from "./vault-folder-map";

// The folder a document shows in. E-signed documents and screening documents go by their type; everything else by category.
// A document with no category is in "Other".
export function vaultFolderOf(doc: { category: DocumentCategory | string | null; documentType: string }): VaultFolderKey {
  if (SIGNED_DOCUMENT_TYPES.includes(doc.documentType)) return "Signed";
  if (SCREENING_TYPE_PATTERN.test(doc.documentType)) return "Screening";
  return (doc.category ? CATEGORY_FOLDER[doc.category as DocumentCategory] : undefined) ?? VAULT_OTHER_FOLDER;
}
