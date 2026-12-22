import type { SelectOption } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { AppError } from "@/lib/errors";
import { clampPage } from "@/lib/sort/clamp-page";
import { deadlineClearHref } from "../_lib/deadline-clear-href";
import { deadlineEmpty } from "../_lib/deadline-empty";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";
import { getDeadlineMatrix } from "@/server/deadlines/get-deadline-matrix";
import { getDeadlineWorkload } from "@/server/deadlines/get-deadline-workload";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { DeadlineCalendarSection } from "./DeadlineCalendarSection";
import { DeadlineMatrixView } from "./DeadlineMatrixView";
import { DeadlineTableView } from "./DeadlineTableView";
import { DeadlineWorkloadView } from "./DeadlineWorkloadView";
import { ViewError } from "./ViewError";

// Loads the data for the chosen view and renders it. The calendar shows one month (or the From and To range); the other views take no range.
export async function DeadlineViewBody({ search, companies, owners }: { search: DeadlineSearch; companies: SelectOption[]; owners: SelectOption[] }) {
  const ctx = await requireCtx();
  const empty = deadlineEmpty(search, companies, owners);
  const clearHref = deadlineClearHref(search);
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
      const read = (page: number) => listDeadlines(ctx, { ...filters, ...overdueOnly, ...unconfirmedOnly, from: search.from, to: search.to, page, limit: 50, sort: search.sort });
      let data = await read(search.page);
      // A page past the end (the last row of the last page was just closed) shows the last page. Clamped here, not in the service,
      // which other callers read page by page until one is empty.
      const page = clampPage(search.page, data.total, data.limit);
      if (page !== search.page) data = await read(page);
      return <DeadlineTableView data={data} search={{ ...search, page }} empty={empty} clearHref={clearHref} />;
    }
    if (search.view === "calendar") {
      return <DeadlineCalendarSection ctx={ctx} search={search} query={{ ...filters, ...overdueOnly, ...unconfirmedOnly }} todayKey={storedDayKey(sgToday())} />;
    }
    if (search.view === "workload") {
      // Workload counts every open deadline by owner; it takes no date range.
      const data = await getDeadlineWorkload(ctx, { ...filters, ...unconfirmedOnly, ...(search.overdue ? { overdue: true } : {}), status: ["OPEN"] });
      return <DeadlineWorkloadView data={data} search={search} empty={empty} clearHref={clearHref} />;
    }
    const data = await getDeadlineMatrix(ctx, { ...filters, ...unconfirmedOnly, ...(search.overdue ? { overdue: true } : {}) });
    return <DeadlineMatrixView data={data} search={search} empty={empty} clearHref={clearHref} />;
  } catch (err) {
    if (err instanceof AppError) return <ViewError message={err.message} />;
    throw err;
  }
}
