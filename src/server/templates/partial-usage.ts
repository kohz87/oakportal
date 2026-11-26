import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";

// How many live templates use each partial, keyed by reference name.
export async function partialUsageCounts(ctx: Ctx): Promise<Map<string, number>> {
  const templates = await getScopedDb(ctx).documentTemplate.findMany({
    where: { deletedAt: null },
    select: { contentJson: true },
  });
  const counts = new Map<string, number>();
  for (const template of templates) {
    if (!isTiptapNode(template.contentJson)) continue;
    for (const key of templatePartialKeys(template.contentJson)) {
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  return counts;
}
