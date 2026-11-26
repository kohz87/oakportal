import { formatMoneyCents } from "@/lib/time/format-money-cents";
import { formatIntakeValue } from "./format-intake-value";
import type { ChangeLine } from "./summarize-changes";
import type { ShownFinancialReading } from "./shown-financial-reading";

// The reading one field per line, so the approver sees the vendor, the dates, the totals and every line item.
export function shownReadingLines(reading: ShownFinancialReading): ChangeLine[] {
  const currency = reading.currency || "SGD";
  const money = (value: string | null | undefined) => {
    if (value === null || value === undefined) return formatIntakeValue(null);
    return /^-?\d{1,15}$/.test(value) ? formatMoneyCents(Number(value), currency) : value;
  };
  const fields: [string, string | null | undefined, boolean][] = [
    ["Document type", reading.kind ? reading.kind.charAt(0) + reading.kind.slice(1).toLowerCase() : reading.kind, false],
    ["Vendor", reading.vendorName, false],
    ["Document number", reading.documentNumber, false],
    ["Document date", reading.documentDate, false],
    ["Due date", reading.dueDate, false],
    ["Currency", reading.currency, false],
    ["Subtotal", reading.subtotalCents, true],
    ["Tax", reading.taxCents, true],
    ["Total", reading.totalCents, true],
  ];
  const lines: ChangeLine[] = [];
  for (const [label, value, isMoney] of fields) {
    if (value === undefined) continue;
    lines.push({ label, value: isMoney ? money(value) : formatIntakeValue(value) });
  }
  (reading.lines ?? []).forEach((line, index) => {
    lines.push({
      label: "Line " + (index + 1),
      value: line.description + ": " + line.quantity + " x " + money(line.unitPriceCents) + " = " + money(line.amountCents),
    });
  });
  return lines;
}
