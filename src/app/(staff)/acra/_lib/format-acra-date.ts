import { formatDate } from "@/lib/time/format";

// ACRA stores dates as "2013-11-27". Shows "27 Nov 2013"; text that is not an ISO date is returned as it is.
export function formatAcraDate(value: string | null | undefined): string {
  if (!value) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return value;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 4));
  return Number.isNaN(date.getTime()) ? value : formatDate(date);
}
