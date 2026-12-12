import { getScopedDb } from "@/lib/db/scoped";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { sortRows } from "@/lib/sort/sort-rows";
import type { SortState } from "@/lib/sort/sort-types";
import { effectiveEnvelopeStatus } from "./effective-envelope-status";
import { envelopeStatusLabel } from "./envelope-status-label";

// The ids of one page of envelopes in a column's order. A sort needs the whole matching list in order, so only the sort
// fields of every match are read (the company names and the sent dates only when that column is the sort); the page's rows
// are then loaded in full by the caller. Matches that tie keep the newest first. Status sorts by the word shown.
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
    select: { id: true, title: true, status: true, expiresAt: true, companyId: true, createdAt: true, completedAt: true },
  });
  const companyIds = [...new Set(keys.map((row) => row.companyId).filter((id): id is string => id !== null))];
  const companies = sort.key === "companyName" && companyIds.length > 0 ? await scoped.company.findMany({ where: { id: { in: companyIds } }, select: { id: true, name: true } }) : [];
  const sent =
    sort.key === "sentAt" && keys.length > 0
      ? await scoped.esigningEnvelopeEvent.findMany({ where: { envelopeId: { in: keys.map((row) => row.id) }, action: "SENT" }, orderBy: { createdAt: "asc" }, select: { envelopeId: true, createdAt: true } })
      : [];
  const companyName = new Map(companies.map((row) => [row.id, row.name]));
  const sentAt = new Map<string, Date>();
  for (const event of sent) if (!sentAt.has(event.envelopeId)) sentAt.set(event.envelopeId, event.createdAt);
  const sorted = sortRows(keys, sort, (row, key) =>
    key === "status"
      ? envelopeStatusLabel(effectiveEnvelopeStatus(row, now))
      : key === "companyName"
        ? row.companyId
          ? companyName.get(row.companyId)
          : null
        : key === "sentAt"
          ? sentAt.get(row.id)
          : (row as Record<string, unknown>)[key],
  );
  return paginateRows(sorted, page, pageSize).map((row) => row.id);
}
