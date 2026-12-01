import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { countsByTab } from "./count-by-tab";
import { isEnvelopeTab } from "./is-envelope-tab";
import { TAB_STATUSES } from "./envelope-tabs";
import { listEnvelopesSchema } from "./schemas";
import { escapeLike } from "@/lib/db/escape-like";
import { effectiveEnvelopeStatus } from "./effective-envelope-status";
import { effectiveStatusWhere } from "./effective-status-where";
import { lapsedWhere } from "./lapsed-where";

export const ENVELOPE_PAGE_SIZE = 50;

// The envelope list: rows for one page, the total that matches, and the tab counts (which follow the search, but not the tab).
// Relations are read in separate scoped queries: the scoped client does not allow nested selects.
export async function listEnvelopes(ctx: Ctx, input: unknown) {
  const data = parseOrThrow(listEnvelopesSchema, input);
  await requirePermission(ctx, "esigning", "read");
  const scoped = getScopedDb(ctx);
  const scope = { deletedAt: null, ...(data.companyId ? { companyId: data.companyId } : {}) };
  const tabStatuses = data.status && isEnvelopeTab(data.status) ? TAB_STATUSES[data.status] : null;
  const exactStatus = data.status && !isEnvelopeTab(data.status) ? [data.status] : null;
  const statuses = exactStatus ?? tabStatuses;
  const q = data.q;
  const now = new Date();
  const searchWhere = q
    ? {
        OR: [
          { title: { contains: escapeLike(q), mode: "insensitive" as const } },
          { company: { is: { name: { contains: escapeLike(q), mode: "insensitive" as const } } } },
          { documents: { some: { fileName: { contains: escapeLike(q), mode: "insensitive" as const } } } },
          { recipients: { some: { name: { contains: escapeLike(q), mode: "insensitive" as const } } } },
        ],
      }
    : null;
  // The tab counts follow the search, so they agree with the list under it; they never follow the tab.
  const counted = searchWhere ? { AND: [searchWhere] as never } : {};
  const and = [statuses ? effectiveStatusWhere(statuses, now) : null, searchWhere].filter((part) => part !== null);
  const where = { ...scope, ...(and.length > 0 ? { AND: and as never } : {}) };
  const [total, grouped, lapsed, rows] = await Promise.all([
    scoped.esigningEnvelope.count({ where }),
    scoped.esigningEnvelope.groupBy({ by: ["status"], where: { ...scope, ...counted }, _count: { _all: true } }),
    scoped.esigningEnvelope.groupBy({ by: ["status"], where: { ...scope, ...counted, ...lapsedWhere(now) } as never, _count: { _all: true } }),
    scoped.esigningEnvelope.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (data.page - 1) * ENVELOPE_PAGE_SIZE,
      take: ENVELOPE_PAGE_SIZE,
      select: { id: true, title: true, status: true, expiresAt: true, companyId: true, createdAt: true },
    }),
  ]);
  const ids = rows.map((row) => row.id);
  const companyIds = [...new Set(rows.map((row) => row.companyId).filter((id): id is string => id !== null))];
  const [companies, documentCounts, signerRows, sentEvents] = await Promise.all([
    companyIds.length > 0
      ? scoped.company.findMany({ where: { id: { in: companyIds } }, select: { id: true, name: true } })
      : Promise.resolve([]),
    ids.length > 0
      ? scoped.esigningEnvelopeDocument.groupBy({ by: ["envelopeId"], where: { envelopeId: { in: ids } }, _count: { _all: true } })
      : Promise.resolve([]),
    ids.length > 0
      ? scoped.esigningEnvelopeRecipient.groupBy({
          by: ["envelopeId", "status"],
          where: { envelopeId: { in: ids }, type: "SIGNER", removedAt: null },
          _count: { _all: true },
        })
      : Promise.resolve([]),
    ids.length > 0
      ? scoped.esigningEnvelopeEvent.findMany({
          where: { envelopeId: { in: ids }, action: "SENT" },
          orderBy: { createdAt: "asc" },
          select: { envelopeId: true, createdAt: true },
        })
      : Promise.resolve([]),
  ]);
  const byStatus: Record<string, number> = {};
  for (const row of grouped) byStatus[row.status] = row._count._all;
  // Overdue sent or in-progress envelopes count as Expired, as they read on the page.
  for (const row of lapsed) {
    byStatus[row.status] = (byStatus[row.status] ?? 0) - row._count._all;
    byStatus.EXPIRED = (byStatus.EXPIRED ?? 0) + row._count._all;
  }
  const companyName = new Map(companies.map((company) => [company.id, company.name]));
  const documents = new Map(documentCounts.map((row) => [row.envelopeId, row._count._all]));
  const sentAt = new Map<string, Date>();
  for (const event of sentEvents) if (!sentAt.has(event.envelopeId)) sentAt.set(event.envelopeId, event.createdAt);
  return {
    total,
    page: data.page,
    pageSize: ENVELOPE_PAGE_SIZE,
    counts: countsByTab(byStatus),
    rows: rows.map((row) => {
      const signers = signerRows.filter((signer) => signer.envelopeId === row.id);
      return {
        id: row.id,
        title: row.title,
        status: effectiveEnvelopeStatus(row, now),
        companyId: row.companyId,
        companyName: row.companyId ? (companyName.get(row.companyId) ?? null) : null,
        documentCount: documents.get(row.id) ?? 0,
        signerCount: signers.reduce((sum, signer) => sum + signer._count._all, 0),
        signedCount: signers.filter((signer) => signer.status === "SIGNED").reduce((sum, signer) => sum + signer._count._all, 0),
        sentAt: sentAt.get(row.id) ?? null,
        createdAt: row.createdAt,
      };
    }),
  };
}
