import { formatDate } from "@/lib/time/format-date";
import type { PillTone } from "@/components/ui";
import type { PipelineStatus } from "@/generated/prisma/client";
import { queueStatusLabel } from "@/server/vault/queue-status-label";
import type { FinancialReviewStatus } from "@/server/vault/financial/financial-types";
import { queueStatusTone } from "@/app/(staff)/documents/vault/_lib/queue-status-tone";
import { categoryLabel } from "./category-label";

export interface VaultRow {
  id: string;
  name: string;
  source: string;
  category: string;
  date: string;
  /** The date as a number, so the Date column sorts by day and not by the words shown. */
  dateMs: number;
  status: string;
  /** Set when status is already plain words (vault files); generated documents leave it out and show their stored status. */
  statusTone?: PillTone;
  href: string;
}

// The fields of a row from listVaultDocuments that the table needs.
export interface VaultDocumentInput {
  id: string;
  fileName: string;
  category: string | null;
  createdAt: Date;
  pipelineStatus: string;
  financialStatus: FinancialReviewStatus | null;
  uploadedByName: string | null;
}

// The vault files as table rows: name, where they came from, category, the date added, and the same status words as the vault.
export function toVaultRows(documents: readonly VaultDocumentInput[]): VaultRow[] {
  return documents.map((doc) => {
    const status = queueStatusLabel(doc.pipelineStatus as PipelineStatus, doc.financialStatus);
    return {
      id: doc.id,
      name: doc.fileName,
      source: doc.uploadedByName ? "Uploaded by " + doc.uploadedByName : "Sent by the client",
      category: doc.category ? categoryLabel(doc.category) : "Not sorted",
      date: formatDate(doc.createdAt),
      dateMs: doc.createdAt.getTime(),
      status,
      statusTone: queueStatusTone(status),
      href: "/documents/vault/" + doc.id,
    };
  });
}
