import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import type { Ctx } from "@/lib/ctx/types";
import { EMPTY_TEMPLATE_DOC } from "@/lib/templates/empty-template-doc";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { repairSections } from "./convert-word/repair-sections";

// The live partials named in keys, plus the partials those refer to, by reference name.
// A name with no live partial is left out; the renderer then shows a missing-partial notice.
// Give the caller's transaction to see the partials it has just made.
export async function loadPartialMap(ctx: Ctx, keys: readonly string[], db: Pick<ScopedTx, "templatePartial" | "documentTemplateVersion"> = getScopedDb(ctx)): Promise<Map<string, TiptapNode>> {
  const map = new Map<string, TiptapNode>();
  let pending = [...new Set(keys)];
  while (pending.length > 0) {
    const rows = await repairSections(db, await db.templatePartial.findMany({
      where: { deletedAt: null, name: { in: pending } },
      select: { id: true, name: true, contentJson: true },
    }));
    const next = new Set<string>();
    for (const row of rows) {
      if (map.has(row.name)) continue;
      const doc = isTiptapNode(row.contentJson) ? row.contentJson : (EMPTY_TEMPLATE_DOC as TiptapNode);
      map.set(row.name, doc);
      for (const key of templatePartialKeys(doc)) {
        if (!map.has(key)) next.add(key);
      }
    }
    pending = [...next];
  }
  return map;
}
