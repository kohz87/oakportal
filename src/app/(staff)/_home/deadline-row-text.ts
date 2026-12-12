import type { HomeItem } from "@/server/home/home-item";
import { formatDayKey } from "@/lib/time/format-day-key";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { shortFilingLabel } from "../deadlines/_lib/short-filing-label";
import { periodLabel } from "../deadlines/_lib/period-label";

// Short filing name first; the date leads the second line so a clipped line keeps it.
export function deadlineRowText(item: HomeItem): { title: string; context: string } | null {
  // The folded Form C row copies the first row's fields, so it keeps its own text.
  if (!item.filing || item.folded) return null;
  const title = shortFilingLabel(item.filing.ruleCode, item.filing.rule) + (item.filing.periodKey ? ", " + periodLabel(item.filing.periodKey, null, item.filing.ruleCode) : "");
  const date = (item.source === "overdue-deadline" ? "Was due " : "Due ") + formatDayKey(item.dayKey);
  const context = item.companyName ? date + " · " + shortCompanyName(item.companyName) : date;
  return { title, context };
}
