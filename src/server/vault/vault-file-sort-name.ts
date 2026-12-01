import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { readableFileName } from "@/lib/labels/readable-file-name";

export interface VaultFileSortRow {
  fileName: string;
  originalFileName: string;
  category: string | null;
  createdAt: Date;
}

// The name the vault list shows for a file, built the same way the list builds it: the stored names are masked first (an ID number
// shows as S••••567A), then the readable name is made from the masked text. Sorting by this keeps a hidden digit from deciding the order.
export function vaultFileSortName(row: VaultFileSortRow, companyName: string | null): string {
  return readableFileName({
    fileName: maskIdText(row.fileName),
    originalFileName: maskIdText(row.originalFileName),
    category: row.category,
    companyName,
    createdAt: row.createdAt,
  });
}
