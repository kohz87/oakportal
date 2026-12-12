import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { countsByTab } from "./count-by-tab";
import { isEnvelopeTab } from "./is-envelope-tab";
import { TAB_STATUSES } from "./envelope-tabs";
import { listEnvelopesSchema } from "./schemas";
import { buildEnvelopeSearchWhere } from "./build-envelope-search-where";
import { effectiveEnvelopeStatus } from "./effective-envelope-status";
import { effectiveStatusWhere } from "./effective-status-where";
import { lapsedWhere } from "./lapsed-where";
import { isStandInEnvelopeTitle } from "@/lib/labels/is-stand-in-envelope-title";
import { readableEnvelopeTitle } from "@/lib/labels/readable-envelope-title";
import { loadEnvelopeFollowUps } from "./load-envelope-follow-ups";
import { loadEnvelopeDocumentNames } from "./load-envelope-document-names";
import { loadEnvelopeMatchLines } from "./load-envelope-match-lines";
import { ENVELOPE_PAGE_SIZE, loadEnvelopePage } from "./load-envelope-page";

// The envelope list: rows for one page, the total that matches, and the tab counts (which follow the search, but not the tab).
// Relations are read in separate scoped queries: the scoped client does not allow nested selects.
// With options.matchLines, each row also says what the search matched when its title does not hold the text; it is opt-in, so the agent tool
// that shares this list never returns file or recipient names.
// options.followUp adds each row's signer names, next signers and latest activity, opt-in for the same reason.
export async function listEnvelopes(ctx: Ctx, input: unknown, options: { matchLines?: boolean; followUp?: boolean } = {}) {
  const data = parseOrThrow(listEnvelopesSchema, input);
  await requirePermission(ctx, "esigning", "read");
  const scoped = getScopedDb(ctx);
  const scope = { deletedAt: null, ...(data.companyId ? { companyId: data.companyId } : {}) };
  const tabStatuses = data.status && isEnvelopeTab(data.status) ? TAB_STATUSES[data.status] : null;
  const exactStatus = data.status && !isEnvelopeTab(data.status) ? [data.status] : null;
  const statuses = exactStatus ?? tabStatuses;
  const q = data.q;
  const now = new Date();
  const searchWhere = buildEnvelopeSearchWhere(q);
  // The tab counts follow the search, so they agree with the list under it; they never follow the tab.
  const counted = searchWhere ? { AND: [searchWhere] as never } : {};
  const and = [statuses ? effectiveStatusWhere(statuses, now) : null, searchWhere].filter((part) => part !== null);
  const where = { ...scope, ...(and.length > 0 ? { AND: and as never } : {}) };
  const [total, grouped, lapsed, rows] = await Promise.all([
    scoped.esigningEnvelope.count({ where }),
    scoped.esigningEnvelope.groupBy({ by: ["status"], where: { ...scope, ...counted }, _count: { _all: true } }),
    scoped.esigningEnvelope.groupBy({ by: ["status"], where: { ...scope, ...counted, ...lapsedWhere(now) } as never, _count: { _all: true } }),
    loadEnvelopePage(scoped, where, data.page, data.sort, now),
  ]);
  const ids = rows.map((row) => row.id);
  const companyIds = [...new Set(rows.map((row) => row.companyId).filter((id): id is string => id !== null))];
  const [companies, documentCounts, signerRows, sentEvents, codeTitleNames] = await Promise.all([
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
    // Only envelopes titled by a code need their document names, to read as a real title.
    loadEnvelopeDocumentNames(scoped, rows.filter((row) => isStandInEnvelopeTitle(row.title)).map((row) => row.id)),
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
  const listed = rows.map((row) => {
    const signers = signerRows.filter((signer) => signer.envelopeId === row.id);
    return {
      id: row.id,
      title: readableEnvelopeTitle({
        title: row.title,
        documentNames: codeTitleNames.get(row.id) ?? [],
        companyName: row.companyId ? (companyName.get(row.companyId) ?? null) : null,
        createdAt: row.createdAt,
      }),
      status: effectiveEnvelopeStatus(row, now),
      companyId: row.companyId,
      companyName: row.companyId ? (companyName.get(row.companyId) ?? null) : null,
      documentCount: documents.get(row.id) ?? 0,
      signerCount: signers.reduce((sum, signer) => sum + signer._count._all, 0),
      signedCount: signers.filter((signer) => signer.status === "SIGNED").reduce((sum, signer) => sum + signer._count._all, 0),
      sentAt: sentAt.get(row.id) ?? null,
      createdAt: row.createdAt,
      completedAt: row.completedAt,
    };
  });
  const matches = options.matchLines ? await loadEnvelopeMatchLines(scoped, listed, q) : new Map<string, string>();
  const followUps = options.followUp
    ? await loadEnvelopeFollowUps(
        scoped,
        listed.map((row, index) => ({ id: row.id, status: row.status, signingOrder: rows[index]!.signingOrder, deliveryMethod: rows[index]!.deliveryMethod })),
      )
    : null;
  return {
    total,
    page: data.page,
    pageSize: ENVELOPE_PAGE_SIZE,
    counts: countsByTab(byStatus),
    rows: listed.map((row) => ({ ...row, matched: matches.get(row.id) ?? null, followUp: followUps?.get(row.id) ?? null })),
  };
}
