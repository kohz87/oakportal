import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { DeletedItem } from "./deleted-item";
import { BIN_LIST_LIMIT } from "./deleted-kinds";
import { findReplacedWordTemplates } from "./find-replaced-word-templates";

export async function loadDeletedTemplates(ctx: Ctx): Promise<DeletedItem[]> {
  const rows = await getScopedDb(ctx).documentTemplate.findMany({
    where: { deletedAt: { not: null } },
    select: { id: true, name: true, deletedAt: true },
    orderBy: [{ deletedAt: "desc" }, { id: "desc" }],
    take: BIN_LIST_LIMIT,
  });
  const replaced = await findReplacedWordTemplates(ctx);
  return rows.map((row) => ({
    kind: "template",
    id: row.id,
    label: row.name,
    ...(replaced.has(row.id) ? { detail: "Word template, replaced by its Oakportal version. It stays here until somebody deletes it.", replacedWord: true } : {}),
    deletedAt: row.deletedAt as Date,
    deletedById: null,
    reason: null,
  }));
}
