import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { FIELD_TOKEN } from "@/lib/templates/placeholder-token";
import { findWordNotice } from "@/lib/templates/word-section/find-word-notice";
import { repairSections } from "@/server/templates/convert-word/repair-sections";
import type { ScopeItem } from "./load-scope-wordings";
import { readLibraryScope } from "./read-library-scope";

// The text behind the scopes of work an agreement keeps as HTML, by item: that of the version of the section it was made with, when it says the very same. The HTML cannot say that a date prints as its day, month or year
// alone. Without the mistakes of an old conversion. Only for a copy with details to fill in; nothing is stored, and the agreement's own words stay the ones that print.
export async function loadScopeDocs(ctx: Ctx, items: readonly ScopeItem[]): Promise<Map<string, unknown>> {
  const found = new Map<string, unknown>();
  const asking = items.filter(({ partialContentSnapshot: copy }) => findWordNotice(copy) === null && copy.search(FIELD_TOKEN) >= 0);
  if (asking.length === 0) return found;
  const db = getScopedDb(ctx);
  const ids = [...new Set(asking.map((item) => item.sowPartialId))];
  const select = { version: true, content: true, contentJson: true, placeholders: true } as const;
  const [sections, versions] = await Promise.all([
    db.templatePartial.findMany({ where: { id: { in: ids } }, select: { id: true, ...select } }),
    db.templatePartialVersion.findMany({ where: { partialId: { in: ids } }, select: { partialId: true, ...select } }),
  ]);
  const records = [...sections, ...versions.map(({ partialId, ...one }) => ({ id: partialId, ...one }))];
  for (const item of asking) {
    for (const record of records.filter((one) => one.id === item.sowPartialId && one.version === item.partialVersion)) {
      const read = await readLibraryScope(record);
      if ("problem" in read || read.content !== item.partialContentSnapshot) continue;
      found.set(item.id, (await repairSections(db, [{ id: record.id, contentJson: read.contentJson }]))[0]!.contentJson);
      break;
    }
  }
  return found;
}
