import { optionalTextValue as text } from "./optional-text-value";
import { patchMoneyToCents as cents } from "./patch-money-to-cents";
import type { ShownFinancialLine, ShownFinancialReading } from "./shown-financial-reading";

// An agent's correction (money typed as "1,234.50") as the reading the approver would get: fields the agent left out stay out.
export function patchToShownReading(patch: Record<string, unknown>): ShownFinancialReading {
  const lines = Array.isArray(patch.lines)
    ? patch.lines.map((raw): ShownFinancialLine => {
        const line = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
        return {
          description: typeof line.description === "string" ? line.description : "",
          quantity: typeof line.quantity === "string" ? line.quantity : "1",
          unitPriceCents: cents(line.unitPrice) ?? null,
          amountCents: cents(line.amount) ?? null,
        };
      })
    : undefined;
  return {
    kind: text(patch.kind),
    vendorName: text(patch.vendorName),
    documentNumber: text(patch.documentNumber),
    documentDate: text(patch.documentDate),
    dueDate: text(patch.dueDate),
    currency: text(patch.currency),
    subtotalCents: cents(patch.subtotal),
    taxCents: cents(patch.tax),
    totalCents: cents(patch.total),
    lines,
  };
}
