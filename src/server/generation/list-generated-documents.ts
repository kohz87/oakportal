import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { escapeLike } from "@/lib/db/escape-like";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { loadSignedDates } from "./load-signed-dates";
import { listGeneratedDocumentsSchema } from "./schemas";

const LIST_LIMIT = 200;

// Generated documents, newest first (archived ones only when asked for; one batch's documents when a batch is given). Search matches the title, the company name or the template name.
export async function listGeneratedDocuments(ctx: Ctx, input: unknown) {
  const { status, q, companyId, batchId } = parseOrThrow(listGeneratedDocumentsSchema, input);
  await requirePermission(ctx, "generation", "read");
  const db = getScopedDb(ctx);
  const where: Prisma.GeneratedDocumentWhereInput = { deletedAt: null };
  if (companyId) where.companyId = companyId;
  if (batchId) where.batchItem = { batchId };
  // Archived documents stay out of "all"; they show only under the Archived filter.
  where.status = status === "all" ? { not: "ARCHIVED" } : status;
  const term = q.trim();
  if (term) {
    const like = escapeLike(term);
    const [companies, templates] = await Promise.all([
      db.company.findMany({ where: { name: { contains: like, mode: "insensitive" } }, select: { id: true }, take: LIST_LIMIT }),
      db.documentTemplate.findMany({ where: { name: { contains: like, mode: "insensitive" } }, select: { id: true }, take: LIST_LIMIT }),
    ]);
    where.OR = [ // combined with companyId by AND at the top level
      { title: { contains: like, mode: "insensitive" } },
      { companyId: { in: companies.map((company) => company.id) } },
      { templateId: { in: templates.map((template) => template.id) } },
    ];
  }
  const rows = await db.generatedDocument.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: LIST_LIMIT,
    select: {
      id: true,
      title: true,
      status: true,
      companyId: true,
      templateId: true,
      createdById: true,
      finalizedAt: true,
      signedAt: true,
      unfinalizedAt: true,
      updatedAt: true,
    },
  });
  const companyIds = rows.flatMap((row) => (row.companyId ? [row.companyId] : []));
  const templateIds = rows.flatMap((row) => (row.templateId ? [row.templateId] : []));
  const [companyRows, templateRows, names, signedDates] = await Promise.all([
    db.company.findMany({ where: { id: { in: companyIds } }, select: { id: true, name: true } }),
    db.documentTemplate.findMany({ where: { id: { in: templateIds } }, select: { id: true, name: true } }),
    loadUserNames(ctx, rows.map((row) => row.createdById)),
    loadSignedDates(ctx, rows),
  ]);
  const companyNames = new Map(companyRows.map((row) => [row.id, row.name]));
  const templateNames = new Map(templateRows.map((row) => [row.id, row.name]));
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    status: row.status,
    companyName: row.companyId ? (companyNames.get(row.companyId) ?? "") : "",
    templateName: row.templateId ? (templateNames.get(row.templateId) ?? "") : "",
    createdByName: names.get(row.createdById) ?? "",
    finalizedAt: row.finalizedAt,
    signedAt: signedDates.get(row.id) ?? null,
    updatedAt: row.updatedAt,
  }));
}

