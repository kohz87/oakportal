import type { HomeItem } from "@/server/home/home-item";
import { formatDayKey } from "@/lib/time/format-day-key";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import { periodLabel } from "../deadlines/_lib/period-label";

// The filing goes first, then whom it is for and when, in the same order as the task rows beside it.
export function deadlineRowText(item: HomeItem): { title: string; context: string } | null {
  // The folded Form C row copies the first row's fields, so it keeps its own text.
  if (!item.filing || item.folded) return null;
  const title = item.filing.rule + (item.filing.periodKey ? ", " + periodLabel(item.filing.periodKey, null, item.filing.ruleCode) : "");
  const date = (item.source === "overdue-deadline" ? "was due " : "due ") + formatDayKey(item.dayKey);
  const context = item.companyName ? shortCompanyName(item.companyName) + " · " + date : date.charAt(0).toUpperCase() + date.slice(1);
  return { title, context };
}
