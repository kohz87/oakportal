import { ButtonLink, Pill } from "@/components/ui";
import { deadlineHref } from "../_lib/deadline-href";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";

// Late filings are due on days before today, so they may sit outside the month on show. This strip says how many there are
// and opens them in the table. Nothing shows when none are late.
export function DeadlineOverdueStrip({ count, search }: { count: number; search: DeadlineSearch }) {
  if (count === 0) return null;
  const href = deadlineHref(search, { view: "table", status: "OPEN", overdue: true, from: undefined, to: undefined, month: undefined, page: 1, deadline: undefined });
  return (
    <p className="foot-note cal-overdue" role="status">
      <Pill tone="red">Overdue</Pill>
      {count === 1 ? "1 deadline is overdue." : String(count) + " deadlines are overdue."}
      <ButtonLink size="sm" href={href}>Show overdue deadlines</ButtonLink>
    </p>
  );
}
