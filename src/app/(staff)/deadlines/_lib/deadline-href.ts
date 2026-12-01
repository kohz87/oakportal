import { FILING_CHIPS } from "./filing-chips";
import type { DeadlineSearch } from "./parse-deadline-search";

export type DeadlineHrefChanges = Partial<DeadlineSearch>;

// The /deadlines address for the current search with some values changed. Empty values and page 1 are left out.
export function deadlineHref(current: DeadlineSearch, changes: DeadlineHrefChanges = {}): string {
  const next: DeadlineSearch = { ...current, ...changes };
  const pairs: [string, string | undefined][] = [
    ["view", next.view],
    ["status", next.status],
    ["companyId", next.companyId],
    ["ownerId", next.ownerId],
    ["from", next.from],
    ["to", next.to],
    ["overdue", next.overdue ? "1" : undefined],
    ["unconfirmed", next.unconfirmed ? "1" : undefined],
    ["pending", next.pending ? "1" : undefined],
    ["check", next.check ? "1" : undefined],
    ["rules", next.rules && next.rules.length > 0 ? next.rules.map((code) => FILING_CHIPS.find((chip) => chip.code === code)?.slug ?? code).join(",") : undefined],
    ["month", next.month],
    ["sort", next.sort?.key],
    ["dir", next.sort?.dir === "desc" ? "desc" : undefined],
    ["page", next.page > 1 ? String(next.page) : undefined],
    ["deadline", next.deadline],
  ];
  const params = new URLSearchParams();
  for (const [key, value] of pairs) {
    if (value) params.set(key, value);
  }
  return "/deadlines?" + params.toString();
}
