import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { defaultWindow } from "../_lib/default-window";
import { loadHolidayNames } from "../_lib/load-holiday-names";
import { monthKeysIn } from "../_lib/month-keys-in";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";
import { getDeadlineCalendar } from "@/server/deadlines/get-deadline-calendar";
import { getDeadlineMatrix } from "@/server/deadlines/get-deadline-matrix";
import { getDeadlineWorkload } from "@/server/deadlines/get-deadline-workload";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { DeadlineCalendarView } from "./DeadlineCalendarView";
import { DeadlineMatrixView } from "./DeadlineMatrixView";
import { DeadlineTableView } from "./DeadlineTableView";
import { DeadlineWorkloadView } from "./DeadlineWorkloadView";
import { ViewError } from "./ViewError";

// Loads the data for the chosen view and renders it. Matrix, calendar and workload need a date range; the table does not.
export async function DeadlineViewBody({ search }: { search: DeadlineSearch }) {
  const ctx = await requireCtx();
  const defaults = defaultWindow(storedDayKey(sgToday()));
  const range = { from: search.from ?? defaults.from, to: search.to ?? defaults.to };
  const filters = {
    status: search.status ? [search.status] : undefined,
    companyId: search.companyId,
    ownerId: search.ownerId,
    ruleCodes: search.rules,
  };
  const overdueOnly = search.overdue ? { overdue: true, status: ["OPEN"] } : {};
  const unconfirmedOnly = {
    ...(search.unconfirmed ? { unconfirmed: true } : {}),
    ...(search.pending ? { pending: true } : {}),
    ...(search.check ? { needsCheck: true } : {}),
  };
  try {
    if (search.view === "table") {
      const data = await listDeadlines(ctx, { ...filters, ...overdueOnly, ...unconfirmedOnly, from: search.from, to: search.to, page: search.page, limit: 50 });
      return <DeadlineTableView data={data} search={search} />;
    }
    if (search.view === "calendar") {
      const data = await getDeadlineCalendar(ctx, { ...filters, ...overdueOnly, ...unconfirmedOnly, ...range });
      const holidays = await loadHolidayNames(ctx);
      return <DeadlineCalendarView data={data} months={monthKeysIn(range)} search={search} holidays={holidays} todayKey={storedDayKey(sgToday())} />;
    }
    if (search.view === "workload") {
      // Workload counts every open deadline by owner; it takes no date range.
      const data = await getDeadlineWorkload(ctx, { ...filters, ...unconfirmedOnly, ...(search.overdue ? { overdue: true } : {}), status: ["OPEN"] });
      return <DeadlineWorkloadView data={data} search={search} />;
    }
    const data = await getDeadlineMatrix(ctx, { ...filters, ...unconfirmedOnly, ...(search.overdue ? { overdue: true } : {}) });
    return <DeadlineMatrixView data={data} search={search} />;
  } catch (err) {
    if (err instanceof AppError) return <ViewError message={err.message} />;
    throw err;
  }
}
