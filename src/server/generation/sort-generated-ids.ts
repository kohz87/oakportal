import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { paginateRows } from "@/lib/sort/paginate-rows";
import { sortRows } from "@/lib/sort/sort-rows";
import type { SortState } from "@/lib/sort/sort-types";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import type { UnfinishedGeneration } from "./drafts/list-wizard-drafts";
import { loadSignedDates } from "./load-signed-dates";

// The ids of one page of the generated documents list in a column's order. A sort needs the whole matching list in order, so only the
// sort fields of every match are read (never the text of a document); the caller loads the page's rows in full. Status sorts by the
// word shown, names without regard to capitals, a missing value goes last in both directions, and documents that tie keep the
// list's own order (last changed first, then id), so none repeats or goes missing between pages. Generations that have made nothing yet
// (drafts) stand among the documents; without a sort the order is the list's own.
export async function sortGeneratedIds(ctx: Ctx, where: object, sort: SortState | undefined, page: number, pageSize: number, drafts: readonly UnfinishedGeneration[] = []): Promise<string[]> {
  const db = getScopedDb(ctx);
  const keys = await db.generatedDocument.findMany({
    where: where as never,
    orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
    select: { id: true, title: true, status: true, companyId: true, templateId: true, templateNameNote: true, createdById: true, updatedAt: true, signedAt: true, unfinalizedAt: true },
  });
  const need = (key: string) => sort?.key === key;
  const [companies, templates, people, signed] = await Promise.all([
    need("companyName") ? db.company.findMany({ where: { id: { in: keys.flatMap((row) => (row.companyId ? [row.companyId] : [])) } }, select: { id: true, name: true } }) : [],
    need("templateName") ? db.documentTemplate.findMany({ where: { id: { in: keys.flatMap((row) => (row.templateId ? [row.templateId] : [])) } }, select: { id: true, name: true } }) : [],
    need("createdByName") ? loadUserNames(ctx, keys.map((row) => row.createdById)) : new Map<string, string>(),
    need("signedAt") ? loadSignedDates(ctx, keys) : new Map<string, Date>(),
  ]);
  const companyName = new Map(companies.map((row) => [row.id, row.name]));
  const templateName = new Map(templates.map((row) => [row.id, row.name]));
  const all = drafts.length === 0 ? keys : [...keys, ...drafts].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime() || (a.id < b.id ? -1 : 1));
  const sorted = sortRows(all, sort, (row, key) => {
    if (key === "title") return row.title;
    if (key === "status") return humanizeEnum(row.status);
    if (key === "updatedAt") return row.updatedAt;
    if ("step" in row) return key === "signedAt" ? null : row[key as "companyName" | "templateName" | "createdByName"];
    if (key === "companyName") return row.companyId ? (companyName.get(row.companyId) ?? null) : null;
    if (key === "templateName") return row.templateNameNote ?? templateName.get(row.templateId ?? "") ?? null;
    if (key === "createdByName") return people.get(row.createdById) ?? null;
    return signed.get(row.id) ?? null;
  });
  return paginateRows(sorted, page, pageSize).map((row) => row.id);
}
