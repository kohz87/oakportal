import type { Ctx } from "@/lib/ctx/types";
import { AppError } from "@/lib/errors";
import { getDeadlineCalendar } from "@/server/deadlines/get-deadline-calendar";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { loadHolidayNames } from "../_lib/load-holiday-names";
import { monthBounds } from "../_lib/month-bounds";
import { monthKeysIn } from "../_lib/month-keys-in";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";
import { DeadlineCalendarNav } from "./DeadlineCalendarNav";
import { DeadlineCalendarView } from "./DeadlineCalendarView";
import { DeadlineOverdueStrip } from "./DeadlineOverdueStrip";
import { ViewError } from "./ViewError";

export interface DeadlineCalendarSectionProps {
  ctx: Ctx;
  search: DeadlineSearch;
  /** The filters every view shares (status, client, owner, filing types and the tile filters). */
  query: Record<string, unknown>;
  /** Today as a "YYYY-MM-DD" Singapore day key. */
  todayKey: string;
}

// The calendar view: one month at a time (the month in the address, the current month by default), with month links and an
// Overdue strip. A From or To date in the filters shows that range instead, without month links.
export async function DeadlineCalendarSection({ ctx, search, query, todayKey }: DeadlineCalendarSectionProps) {
  const todayMonth = todayKey.slice(0, 7);
  const month = search.month ?? todayMonth;
  const ranged = Boolean(search.from || search.to);
  const bounds = monthBounds(month);
  const range = { from: search.from ?? bounds.from, to: search.to ?? bounds.to };
  let loaded;
  try {
    loaded = await Promise.all([
      getDeadlineCalendar(ctx, { ...query, ...range }),
      loadHolidayNames(ctx),
      search.overdue ? Promise.resolve(null) : listDeadlines(ctx, { ...query, overdue: true, limit: 1 }),
    ]);
  } catch (err) {
    if (err instanceof AppError) return <ViewError message={err.message} />;
    throw err;
  }
  const [data, holidays, overdue] = loaded;
  return (
    <>
      {ranged ? null : <DeadlineCalendarNav search={search} month={month} todayMonth={todayMonth} />}
      <DeadlineOverdueStrip count={overdue?.total ?? 0} search={search} />
      <DeadlineCalendarView data={data} months={monthKeysIn(range)} search={search} holidays={holidays} todayKey={todayKey} monthInNav={!ranged} />
    </>
  );
}
