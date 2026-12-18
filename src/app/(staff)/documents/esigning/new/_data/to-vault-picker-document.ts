import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { readableFileName } from "@/lib/labels/readable-file-name";
import { formatDate } from "@/lib/time/format";
import type { listVaultDocuments } from "@/server/vault/list-vault-documents";
import type { PickerDocument } from "../_lib/picker-types";

type VaultRow = Awaited<ReturnType<typeof listVaultDocuments>>["rows"][number];

// A vault document as a row of the step 1 picker. A file whose own name is only a code reads as category, company and date, so the envelope is
// not titled with a code.
export function toVaultPickerDocument(row: VaultRow): PickerDocument {
  return {
    id: row.id,
    name: readableFileName({ fileName: row.fileName, originalFileName: maskIdText(row.originalFileName), category: row.category, companyName: row.companyName, createdAt: row.createdAt }),
    companyId: row.companyId,
    companyName: row.companyName,
    detail: [row.category ? humanizeEnum(row.category) : null, formatDate(row.createdAt)].filter(Boolean).join(" · "),
    blockedReason: null,
  };
}
