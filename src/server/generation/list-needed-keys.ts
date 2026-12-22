import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { partialMap } from "@/lib/templates/partial-map";
import { loadPartials } from "./load-partials";
import { neededTemplateKeys } from "./needed-template-keys";

// The keys an agent or an automation gives for each of these templates, by template id. Reads only.
export async function listNeededKeys(ctx: Ctx, templateIds: readonly string[]): Promise<Map<string, string[]>> {
  if (templateIds.length === 0) return new Map();
  const [rows, partials] = await Promise.all([
    getScopedDb(ctx).documentTemplate.findMany({ where: { id: { in: [...templateIds] }, deletedAt: null }, select: { id: true, placeholders: true, contentJson: true, category: true } }),
    loadPartials(ctx),
  ]);
  return new Map(rows.map((row) => [row.id, neededTemplateKeys(row, partialMap(partials))]));
}
