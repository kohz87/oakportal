import { getScopedDb } from "@/lib/db/scoped";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { sortRows } from "@/lib/sort/sort-rows";
import type { SortState } from "@/lib/sort/sort-types";
import { effectiveEnvelopeStatus } from "./effective-envelope-status";
import { envelopeStatusLabel } from "./envelope-status-label";
import { envelopeEventDates } from "./envelope-event-dates";
import { envelopeStageDate } from "./envelope-stage-date";
import { shownExpiry } from "./shown-expiry";

// The ids of one page of envelopes in a column's order. A sort needs the whole matching list in order, so only the sort
// fields of every match are read (the company names and the event dates only when that column is the sort, the newest event of
// each as one grouped query); the page's rows
// are then loaded in full by the caller. Matches that tie keep the newest first. Status sorts by the word the list shows,
// where Sent reads as "In progress"; stageAt is the Sent/Completed column's date.
export async function sortEnvelopeIds(
  scoped: ReturnType<typeof getScopedDb>,
  where: object,
  sort: SortState,
  page: number,
  pageSize: number,
  now: Date,
): Promise<string[]> {
  const keys = await scoped.esigningEnvelope.findMany({
    where: where as never,
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { id: true, title: true, status: true, expiresAt: true, companyId: true, createdAt: true, completedAt: true, voidedAt: true },
  });
  const companyIds = [...new Set(keys.map((row) => row.companyId).filter((id): id is string => id !== null))];
  const companies = sort.key === "companyName" && companyIds.length > 0 ? await scoped.company.findMany({ where: { id: { in: companyIds } }, select: { id: true, name: true } }) : [];
  const events =
    sort.key === "stageAt" && keys.length > 0
      ? await scoped.esigningEnvelopeEvent.findMany({ where: { envelopeId: { in: keys.map((row) => row.id) }, action: { in: ["SENT", "DECLINED"] } }, orderBy: { createdAt: "asc" }, select: { envelopeId: true, action: true, createdAt: true } })
      : [];
  const newest =
    sort.key === "lastActivity" && keys.length > 0
      ? await scoped.esigningEnvelopeEvent.groupBy({ by: ["envelopeId"], where: { envelopeId: { in: keys.map((row) => row.id) } }, _max: { createdAt: true } })
      : [];
  const lastActivity = new Map(newest.map((group) => [group.envelopeId, group._max.createdAt]));
  const companyName = new Map(companies.map((row) => [row.id, row.name]));
  const dates = envelopeEventDates(events);
  const sorted = sortRows(keys, sort, (row, key) => {
    const status = effectiveEnvelopeStatus(row, now);
    return key === "status"
      ? envelopeStatusLabel(status === "SENT" ? "IN_PROGRESS" : status)
      : key === "companyName"
        ? row.companyId
          ? companyName.get(row.companyId)
          : null
        : key === "lastActivity"
          ? lastActivity.get(row.id)
          : key === "stageAt"
            ? envelopeStageDate({ ...row, status }, dates.get(row.id) ?? { sentAt: null, declinedAt: null })?.at
            : key === "expiresAt"
              ? shownExpiry(status, row.expiresAt)
              : (row as Record<string, unknown>)[key];
  });
  return paginateRows(sorted, page, pageSize).map((row) => row.id);
}
