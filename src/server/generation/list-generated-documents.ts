import type { GeneratedDocumentStatus } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import type { UnfinishedGeneration } from "./drafts/list-wizard-drafts";
import { loadSignedDates } from "./load-signed-dates";
import { cancelledLetterWhere } from "./cancelled-letter-where";
import { generatedListWhere } from "./generated-list-where";
import { listGeneratedDocumentsSchema } from "./schemas";
import { sortGeneratedIds } from "./sort-generated-ids";

/** A row of the list. step: set for a generation that has made nothing yet, the step it was left at. */
export type ListedDocument = {
  id: string;
  title: string;
  status: GeneratedDocumentStatus;
  companyId: string | null;
  companyName: string;
  templateName: string;
  createdByName: string;
  finalizedAt: Date | null;
  signedAt: Date | null;
  updatedAt: Date;
  step?: number;
  /** The letter of an agreement that was cancelled before it was in force: it is listed as archived. */
  isCancelledLetter?: boolean;
};

// One page of the generated documents, last changed first unless a column sort is given (archived ones only when asked for; one batch's documents when a batch is given). Search matches the title, the company name or the template name.
// Generations that have made nothing yet stand among them when they are given (listGenerationWork).
export async function listGeneratedDocuments(ctx: Ctx, input: unknown, drafts: readonly UnfinishedGeneration[] = []): Promise<ListedDocument[]> {
  const filters = parseOrThrow(listGeneratedDocumentsSchema, input);
  await requirePermission(ctx, "generation", "read");
  const db = getScopedDb(ctx);
  const where = await generatedListWhere(ctx, filters);
  const select = {
    id: true,
    title: true,
    status: true,
    companyId: true,
    templateId: true,
    templateNameNote: true,
    createdById: true,
    finalizedAt: true,
    signedAt: true,
    unfinalizedAt: true,
    updatedAt: true,
  } as const;
  // A column sort puts the whole match in order first (only its sort fields are read), then the page's rows are read in that order.
  const sortedIds = filters.sort || drafts.length > 0 ? await sortGeneratedIds(ctx, where, filters.sort, filters.page, filters.limit, drafts) : null;
  const rows = sortedIds
    ? await db.generatedDocument.findMany({ where: { id: { in: sortedIds } }, select }).then((found) => sortedIds.flatMap((id) => found.filter((row) => row.id === id)))
    : await db.generatedDocument.findMany({ where, orderBy: [{ updatedAt: "desc" }, { id: "asc" }], skip: (filters.page - 1) * filters.limit, take: filters.limit, select });
  const companyIds = rows.flatMap((row) => (row.companyId ? [row.companyId] : []));
  const templateIds = rows.flatMap((row) => (row.templateId ? [row.templateId] : []));
  const [companyRows, templateRows, names, signedDates, cancelled] = await Promise.all([
    db.company.findMany({ where: { id: { in: companyIds } }, select: { id: true, name: true } }),
    db.documentTemplate.findMany({ where: { id: { in: templateIds } }, select: { id: true, name: true } }),
    loadUserNames(ctx, rows.map((row) => row.createdById)),
    loadSignedDates(ctx, rows),
    filters.status === "ARCHIVED" ? db.generatedDocument.findMany({ where: { id: { in: rows.map((row) => row.id) }, ...cancelledLetterWhere() }, select: { id: true } }) : [],
  ]);
  const companyNames = new Map(companyRows.map((row) => [row.id, row.name]));
  const templateNames = new Map(templateRows.map((row) => [row.id, row.name]));
  const listed = rows.map((row): ListedDocument => ({
    id: row.id,
    title: row.title,
    status: row.status,
    companyId: row.companyId,
    companyName: row.companyId ? (companyNames.get(row.companyId) ?? "") : "",
    templateName: row.templateNameNote ?? templateNames.get(row.templateId ?? "") ?? "",
    createdByName: names.get(row.createdById) ?? "",
    finalizedAt: row.finalizedAt,
    signedAt: signedDates.get(row.id) ?? null,
    updatedAt: row.updatedAt,
    ...(cancelled.some(({ id }) => id === row.id) ? { isCancelledLetter: true } : {}),
  }));
  return sortedIds && drafts.length > 0 ? sortedIds.flatMap((id) => listed.find((row) => row.id === id) ?? drafts.find((row) => row.id === id) ?? []) : listed;
}

