import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import { chunkIds } from "@/lib/ids/chunk-ids";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadNextDeadlineDays } from "./load-next-deadline-days";
import { rosterServiceWhere } from "./roster-service-where";
import { sortKeysSchema } from "./schemas";

export type ServiceSortKeys = {
  id: string;
  companyId: string;
  companyName: string;
  familyName: string;
  serviceName: string;
  status: string;
  cadence: string;
  customCadenceLabel: string | null;
  startDay: string;
  nextDeadlineDay: string | null;
};

// The few fields a column sort of the Services table needs, for every service the status, search, family and company match (not one
// page of them): the page sorts these, cuts one page of ids, and then loads the full rows of just that page. The next deadline is
// only looked up (in groups of ids) when the sort is on it.
export async function listServiceSortKeys(ctx: Ctx, input: unknown): Promise<ServiceSortKeys[]> {
  const args = parseOrThrow(sortKeysSchema, input);
  await requirePermission(ctx, "services", "read");
  const rows = await getScopedDb(ctx).clientService.findMany({
    where: { ...rosterServiceWhere(args.status, args.q, args.companyId), ...(args.family ? { familyName: args.family } : {}) },
    orderBy: [{ serviceName: "asc" }, { id: "asc" }],
    select: {
      id: true,
      companyId: true,
      serviceName: true,
      familyName: true,
      status: true,
      serviceCadence: true,
      customCadenceLabel: true,
      startDate: true,
    },
  });
  // Company names come from their own query (the scoped database does not take relations here), in groups of ids.
  const companyName = new Map<string, string>();
  for (const group of chunkIds([...new Set(rows.map((row) => row.companyId))])) {
    for (const company of await getScopedDb(ctx).company.findMany({ where: { id: { in: group } }, select: { id: true, name: true } })) companyName.set(company.id, company.name);
  }
  const next = new Map<string, string>();
  if (args.withNext) {
    for (const group of chunkIds(rows.map((row) => row.id))) {
      for (const [id, entry] of await loadNextDeadlineDays(ctx, group)) next.set(id, entry.day);
    }
  }
  const keys = rows.map((row) => ({
    id: row.id,
    companyId: row.companyId,
    companyName: companyName.get(row.companyId) ?? "",
    familyName: row.familyName,
    serviceName: row.serviceName,
    status: row.status,
    cadence: row.serviceCadence,
    customCadenceLabel: row.customCadenceLabel,
    startDay: storedDayKey(row.startDate),
    nextDeadlineDay: next.get(row.id) ?? null,
  }));
  // Company order, then service name: the order that equal values keep under any column sort.
  return keys.sort((a, b) => a.companyName.localeCompare(b.companyName) || a.serviceName.localeCompare(b.serviceName) || a.id.localeCompare(b.id));
}
