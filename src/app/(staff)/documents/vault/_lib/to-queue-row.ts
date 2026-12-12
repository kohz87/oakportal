import { shortCompanyName } from "@/lib/labels/short-company-name";
import { formatDate, formatMoneyCents } from "@/lib/time/format";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { readableFileName } from "@/lib/labels/readable-file-name";
import type { PillTone } from "@/components/ui";
import { queueStatusTone } from "./queue-status-tone";
import type { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { queueStatusLabel } from "@/server/vault/queue-status-label";
import type { PipelineStatus } from "@/generated/prisma/enums";
import type { FinancialReviewStatus } from "@/server/vault/financial/financial-types";

export type VaultListRow = Awaited<ReturnType<typeof listVaultDocuments>>["rows"][number];

export interface VaultQueueRowView {
  id: string;
  fileName: string;
  /** What the list shows: the file name, or category, company and date when the name is only a code. */
  displayName: string;
  companyName: string;
  /** The full company name, for the tooltip where the short name is cut. */
  companyFullName: string;
  statusLabel: string;
  statusTone: PillTone;
  duplicate: boolean;
  // Review state of the financial reading (Extracted, In review, Approved); null when the document has none.
  financialStatus: FinancialReviewStatus | null;
  category: string;
  subCategory: string;
  documentType: string;
  pages: string;
  uploaded: string;
  vendor: string;
  documentNumber: string;
  documentDate: string;
  amount: string;
}

// One queue row, with the words and formats the screen shows.
export function toQueueRow(row: VaultListRow): VaultQueueRowView {
  const statusLabel = queueStatusLabel(row.pipelineStatus as PipelineStatus, row.financialStatus);
  return {
    id: row.id,
    fileName: row.fileName,
    displayName: readableFileName({ fileName: row.fileName, originalFileName: row.originalFileName, category: row.category, companyName: row.companyName, createdAt: row.createdAt }),
    companyName: row.companyName ? shortCompanyName(row.companyName) : "No company",
    companyFullName: row.companyName ?? "",
    statusLabel,
    statusTone: queueStatusTone(statusLabel),
    duplicate: row.duplicateStatus === "SUSPECTED",
    financialStatus: row.financialStatus,
    category: row.category ? humanizeEnum(row.category) : "Not set",
    subCategory: row.subCategory ? humanizeEnum(row.subCategory) : "Not set",
    documentType: row.documentType,
    pages: row.pageCount === null ? "—" : String(row.pageCount),
    uploaded: formatDate(row.createdAt),
    vendor: row.vendorName ?? "—",
    documentNumber: row.documentNumber ?? "—",
    documentDate: row.documentDate ? formatDate(row.documentDate) : "—",
    amount: row.totalCents === null ? "—" : formatMoneyCents(row.totalCents, row.currency ?? "SGD"),
  };
}
