import { KeyValue } from "@/components/ui";
import { formatDate, formatMoneyCents } from "@/lib/time/format";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import type { FinancialView } from "@/server/vault/financial/financial-types";

export interface VaultExtractedPanelProps {
  category: string | null;
  subCategory: string | null;
  companyName: string | null;
  reading: FinancialView | null;
}

// What the AI read from the document, as the mockup's "Extracted" list. Amounts are corrected in Financial details below.
export function VaultExtractedPanel({ category, subCategory, companyName, reading }: VaultExtractedPanelProps) {
  const type = category ? humanizeEnum(category) + (subCategory ? " · " + humanizeEnum(subCategory) : "") : "Not set";
  const amount = reading?.totalCents ? formatMoneyCents(Number(reading.totalCents), reading.currency ?? "SGD") : "—";
  return (
    <KeyValue
      pairs={[
        ["Document type", type],
        ["Vendor", reading?.vendorName ?? "—"],
        ["Document #", reading?.documentNumber ?? "—"],
        ["Document date", reading?.documentDate ? formatDate(new Date(reading.documentDate)) : "—"],
        ["Amount", amount],
        ["Company", companyName ?? "No company"],
      ]}
    />
  );
}
