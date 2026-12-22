import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import type { ComposeSource } from "@/lib/templates/compose/compose-types";
import { requirePersonWriter } from "../require-person-writer";
import { composeSource } from "./compose-source";
import { loadClauses } from "./load-clauses";

// Every live template with the parts that can be picked for a new one, by name; the ones that are switched off too. Only for a person who may create templates.
export async function listComposeSources(ctx: Ctx): Promise<ComposeSource[]> {
  requirePersonWriter(ctx);
  await requirePermission(ctx, "templates", "create");
  await requirePermission(ctx, "templates", "read");
  const scoped = getScopedDb(ctx);
  const [clauses, rows] = await Promise.all([
    loadClauses(scoped),
    scoped.documentTemplate.findMany({ where: { deletedAt: null }, orderBy: [{ name: "asc" }, { id: "asc" }], select: { id: true, name: true, version: true, isActive: true, contentJson: true, placeholders: true } }),
  ]);
  return rows.map((row) => composeSource(row, clauses));
}
