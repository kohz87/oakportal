import { formatMoneyCents } from "@/lib/time/format";
import type { FeeTemplateRow } from "@/server/billing/fee-templates/list-fee-templates";

// "S$220.00" for the first default fee line of a variant that has an amount; "No default fee" otherwise.
export function defaultFeeText(templates: readonly FeeTemplateRow[]): string {
  const first = templates.find((template) => template.defaultAmount !== null);
  if (!first || first.defaultAmount === null) return "No default fee";
  return formatMoneyCents(Math.round(Number(first.defaultAmount) * 100), first.currency);
}
