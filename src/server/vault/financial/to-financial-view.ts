import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import type { FinancialFlag, FinancialKind, FinancialReviewStatus, FinancialView } from "./financial-types";

export interface FinancialRowInput {
  documentId: string;
  kind: FinancialKind;
  reviewStatus: FinancialReviewStatus;
  vendorName: string | null;
  documentNumber: string | null;
  documentDate: Date | null;
  dueDate: Date | null;
  currency: string | null;
  subtotalCents: bigint | null;
  taxCents: bigint | null;
  totalCents: bigint | null;
  flags: unknown;
  model: string | null;
  approvedByName: string | null;
  approvedAt: Date | null;
  updatedAt: Date;
  lines: {
    id: string;
    position: number;
    description: string;
    quantity: { toString(): string };
    unitPriceCents: bigint;
    amountCents: bigint;
  }[];
}

// The reading as the screens see it: money as text of integer cents, dates as day keys, flags as stored.
export function toFinancialView(row: FinancialRowInput): FinancialView {
  return {
    documentId: row.documentId,
    kind: row.kind,
    reviewStatus: row.reviewStatus,
    vendorName: row.vendorName,
    documentNumber: row.documentNumber,
    documentDate: row.documentDate ? storedDayKey(row.documentDate) : null,
    dueDate: row.dueDate ? storedDayKey(row.dueDate) : null,
    currency: row.currency,
    subtotalCents: row.subtotalCents === null ? null : row.subtotalCents.toString(),
    taxCents: row.taxCents === null ? null : row.taxCents.toString(),
    totalCents: row.totalCents === null ? null : row.totalCents.toString(),
    flags: Array.isArray(row.flags) ? (row.flags as FinancialFlag[]) : [],
    lines: [...row.lines]
      .sort((a, b) => a.position - b.position)
      .map((line) => ({
        id: line.id,
        position: line.position,
        description: line.description,
        quantity: line.quantity.toString(),
        unitPriceCents: line.unitPriceCents.toString(),
        amountCents: line.amountCents.toString(),
      })),
    model: row.model,
    approvedByName: row.approvedByName,
    approvedAt: row.approvedAt ? row.approvedAt.toISOString() : null,
    updatedAt: row.updatedAt.toISOString(),
  };
}
