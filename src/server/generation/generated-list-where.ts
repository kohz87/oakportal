import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { escapeLike } from "@/lib/db/escape-like";
import { getScopedDb } from "@/lib/db/scoped";
import { cancelledLetterWhere } from "./cancelled-letter-where";
import { listedLetterWhere } from "./listed-letter-where";

const NAME_MATCH_LIMIT = 200;

export interface GeneratedListFilters {
  status: "all" | "DRAFT" | "FINALIZED" | "ARCHIVED";
  q: string;
  companyId?: string;
  batchId?: string;
  ids?: string[];
}

// The Prisma where of the generated documents list. Search matches the title, the company name or the template name.
export async function generatedListWhere(ctx: Ctx, filters: GeneratedListFilters): Promise<Prisma.GeneratedDocumentWhereInput> {
  const db = getScopedDb(ctx);
  const where: Prisma.GeneratedDocumentWhereInput = { deletedAt: null, ...listedLetterWhere() };
  if (filters.ids) where.id = { in: filters.ids };
  if (filters.companyId) where.companyId = filters.companyId;
  if (filters.batchId) where.batchItem = { batchId: filters.batchId };
  // Archived documents stay out of "all"; they show only under the Archived filter, and so does the letter of a cancelled draft.
  where.AND = filters.status === "ARCHIVED" ? { OR: [{ status: "ARCHIVED" }, cancelledLetterWhere()] } : { status: filters.status === "all" ? { not: "ARCHIVED" } : filters.status, NOT: cancelledLetterWhere() };
  const term = filters.q.trim();
  if (term) {
    const like = escapeLike(term);
    const [companies, templates] = await Promise.all([
      db.company.findMany({ where: { name: { contains: like, mode: "insensitive" } }, select: { id: true }, take: NAME_MATCH_LIMIT }),
      db.documentTemplate.findMany({ where: { name: { contains: like, mode: "insensitive" } }, select: { id: true }, take: NAME_MATCH_LIMIT }),
    ]);
    where.OR = [ // combined with companyId by AND at the top level
      { title: { contains: like, mode: "insensitive" } },
      { companyId: { in: companies.map((company) => company.id) } },
      { templateId: { in: templates.map((template) => template.id) } },
    ];
  }
  return where;
}
