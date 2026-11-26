import type { Prisma } from "@/generated/prisma/client";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import type { FinancialValues } from "./build-financial-values";

// A JSON-safe copy of a reading for the audit log's before and after: money as text, dates as day keys.
export function financialSnapshot(values: FinancialValues): Prisma.InputJsonObject {
  const text = (cents: bigint | null) => (cents === null ? null : cents.toString());
  return {
    kind: values.kind,
    vendorName: values.vendorName,
    documentNumber: values.documentNumber,
    documentDate: values.documentDate ? storedDayKey(values.documentDate) : null,
    dueDate: values.dueDate ? storedDayKey(values.dueDate) : null,
    currency: values.currency,
    subtotalCents: text(values.subtotalCents),
    taxCents: text(values.taxCents),
    totalCents: text(values.totalCents),
    lines: values.lines.map((line) => ({
      position: line.position,
      description: line.description,
      quantity: line.quantity,
      unitPriceCents: line.unitPriceCents.toString(),
      amountCents: line.amountCents.toString(),
    })),
  };
}
