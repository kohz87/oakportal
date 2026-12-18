import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { maskIdText } from "@/lib/crypto/id-number/mask-id-text";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { listVaultSchema } from "./schemas";
import { loadCompanyNames } from "./load-company-names";
import { loadFinancialSummaries } from "./load-financial-summaries";
import { loadProcessingRows } from "./load-processing-rows";
import { loadVaultStatusCounts } from "./load-vault-status-counts";
import { buildVaultWhere } from "./vault-list-where";
import { sortVaultIds } from "./sort-vault-ids";
import { NO_RECORD_PIPELINE_STATUS, STATUS_FILTER_KEYS, type StatusFilterKey } from "./vault-status-groups";

// The vault queue: documents of the active workspace, filtered by queue status, category, company, tag and text. The status counts are read only when withCounts is true (they cost extra queries); without it they are all zero.
export async function listVaultDocuments(ctx: Ctx, input: unknown) {
  const args = parseOrThrow(listVaultSchema, input);
  await requirePermission(ctx, "vault", "read");
  const where = buildVaultWhere({
    status: args.status,
    category: args.category ?? null,
    companyId: args.companyId ?? null,
    tagId: args.tagId ?? null,
    q: args.q,
    folderMatch: args.folderMatch,
    ids: args.ids,
  });
  const scoped = getScopedDb(ctx);
  const [found, total, counts] = await Promise.all([
    (async () => {
      const select = {
        id: true,
        fileName: true,
        originalFileName: true,
        documentType: true,
        category: true,
        subCategory: true,
        companyId: true,
        uploadedByName: true,
        createdAt: true,
      } as const;
      if (!args.sort) {
        return scoped.document.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip: ((args.page ?? 1) - 1) * (args.limit ?? 200), take: args.limit ?? 200, select });
      }
      // A column sort puts the whole match in order first, then the page's rows are read in that order.
      const ids = await sortVaultIds(ctx, where, args.sort, args.page ?? 1, args.limit ?? 200);
      const byId = new Map((await scoped.document.findMany({ where: { id: { in: ids } }, select })).map((row) => [row.id, row]));
      return ids.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
    })(),
    scoped.document.count({ where }),
    args.withCounts
      ? loadVaultStatusCounts(ctx, { category: args.category ?? null, companyId: args.companyId ?? null, q: args.q })
      : Promise.resolve(Object.fromEntries(STATUS_FILTER_KEYS.map((key) => [key, 0])) as Record<StatusFilterKey, number>),
  ]);
  const processing = await loadProcessingRows(ctx, found.map((row) => row.id));
  const companies = await loadCompanyNames(ctx, found.flatMap((row) => (row.companyId ? [row.companyId] : [])));
  const financial = await loadFinancialSummaries(ctx, found.map((row) => row.id));
  const rows = found.map((row) => {
    const pd = processing.get(row.id);
    return {
      id: row.id,
      fileName: maskIdText(row.fileName),
      originalFileName: maskIdText(row.originalFileName),
      documentType: row.documentType,
      category: row.category,
      subCategory: row.subCategory,
      companyId: row.companyId,
      companyName: row.companyId ? (companies.get(row.companyId) ?? null) : null,
      uploadedByName: row.uploadedByName,
      createdAt: row.createdAt,
      pipelineStatus: pd?.pipelineStatus ?? NO_RECORD_PIPELINE_STATUS,
      duplicateStatus: pd?.duplicateStatus ?? "NONE",
      pageCount: pd?.pageCount ?? null,
      financialStatus: financial.get(row.id)?.status ?? null,
      vendorName: financial.get(row.id)?.vendorName ?? null,
      documentNumber: financial.get(row.id)?.documentNumber ?? null,
      documentDate: financial.get(row.id)?.documentDate ?? null,
      currency: financial.get(row.id)?.currency ?? null,
      totalCents: financial.get(row.id)?.totalCents ?? null,
    };
  });
  return { rows, total, counts };
}
