import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { DeletedItem } from "./deleted-item";
import { BIN_LIST_LIMIT } from "./deleted-kinds";
import { generatedBinDetail } from "./generated-bin-detail";

export async function loadDeletedGenerated(ctx: Ctx): Promise<DeletedItem[]> {
  const scoped = getScopedDb(ctx);
  const rows = await scoped.generatedDocument.findMany({
    // Drafts the system retired itself (a failed agreement draft) are clean-up, not user deletions, so they are not listed.
    where: { deletedAt: { not: null }, discardedBySystem: false },
    select: { id: true, title: true, deletedAt: true, status: true, createdAt: true, companyId: true, templateId: true, templateVersion: true },
    orderBy: [{ deletedAt: "desc" }, { id: "desc" }],
    take: BIN_LIST_LIMIT,
  });
  // The scoped client loads no relations, so the company and template names are read by id.
  const [companies, templates] = await Promise.all([
    scoped.company.findMany({ where: { id: { in: rows.flatMap((row) => (row.companyId ? [row.companyId] : [])) } }, select: { id: true, name: true } }),
    scoped.documentTemplate.findMany({ where: { id: { in: rows.flatMap((row) => (row.templateId ? [row.templateId] : [])) } }, select: { id: true, name: true } }),
  ]);
  const companyById = new Map(companies.map((company) => [company.id, company]));
  const templateById = new Map(templates.map((template) => [template.id, template]));
  return rows.map((row) => ({
    kind: "generated",
    id: row.id,
    label: row.title,
    detail: generatedBinDetail({
      status: row.status,
      createdAt: row.createdAt,
      templateVersion: row.templateVersion,
      company: companyById.get(row.companyId ?? "") ?? null,
      template: templateById.get(row.templateId ?? "") ?? null,
    }),
    deletedAt: row.deletedAt as Date,
    deletedById: null,
    reason: null,
  }));
}
