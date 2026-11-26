import { optionalTextValue } from "./optional-text-value";
import type { ShownFinancialLine, ShownFinancialReading } from "./shown-financial-reading";

// The snapshot an agent's approval carries (the reading as it was when the agent proposed approving it).
export function snapshotToShownReading(snapshot: Record<string, unknown>): ShownFinancialReading {
  const text = (value: unknown): string | null => optionalTextValue(value) ?? null;
  const lines = Array.isArray(snapshot.lines)
    ? snapshot.lines.map((raw): ShownFinancialLine => {
        const line = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
        return {
          description: typeof line.description === "string" ? line.description : "",
          quantity: typeof line.quantity === "string" ? line.quantity : "1",
          unitPriceCents: text(line.unitPriceCents),
          amountCents: text(line.amountCents),
        };
      })
    : [];
  return {
    kind: text(snapshot.kind),
    vendorName: text(snapshot.vendorName),
    documentNumber: text(snapshot.documentNumber),
    documentDate: text(snapshot.documentDate),
    dueDate: text(snapshot.dueDate),
    currency: text(snapshot.currency),
    subtotalCents: text(snapshot.subtotalCents),
    taxCents: text(snapshot.taxCents),
    totalCents: text(snapshot.totalCents),
    lines,
  };
}
