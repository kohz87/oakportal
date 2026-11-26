import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";

// Live templates whose document references the partial, by name.
export async function templatesUsingPartial(ctx: Ctx, key: string): Promise<{ id: string; name: string }[]> {
  await requirePermission(ctx, "templates", "read");
  const rows = await getScopedDb(ctx).documentTemplate.findMany({
    where: { deletedAt: null },
    orderBy: { name: "asc" },
    select: { id: true, name: true, contentJson: true },
  });
  return rows
    .filter((row) => isTiptapNode(row.contentJson) && templatePartialKeys(row.contentJson).includes(key))
    .map((row) => ({ id: row.id, name: row.name }));
}
