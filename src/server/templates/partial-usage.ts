import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { clausesWithin } from "@/lib/templates/clauses-within";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import { loadPartialKeys } from "./load-partial-keys";

const PAGE_SIZE = 100;

// How many live templates print each partial, named by the template or by another partial it prints, keyed by reference name. Templates are read a page at a time (by id), so
// the whole set of template bodies is never held in memory at once.
export async function partialUsageCounts(ctx: Ctx): Promise<Map<string, number>> {
  const scoped = getScopedDb(ctx);
  const keysOf = await loadPartialKeys(scoped);
  const counts = new Map<string, number>();
  let after: string | null = null;
  for (;;) {
    const page: { id: string; contentJson: unknown }[] = await scoped.documentTemplate.findMany({
      where: { deletedAt: null, ...(after ? { id: { gt: after } } : {}) },
      orderBy: { id: "asc" },
      take: PAGE_SIZE,
      select: { id: true, contentJson: true },
    });
    for (const template of page) {
      if (!isTiptapNode(template.contentJson)) continue;
      for (const key of clausesWithin(templatePartialKeys(template.contentJson), keysOf)) {
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    if (page.length < PAGE_SIZE) return counts;
    after = page[page.length - 1].id;
  }
}
