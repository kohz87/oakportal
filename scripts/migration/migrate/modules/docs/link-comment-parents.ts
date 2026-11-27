import type { MigrationContext } from "../../context/types";
import { delegateFor } from "../../engine/delegate-for";
import { SOURCE_DOCS_MORE } from "../../source-map/source-docs-more";

// Second pass for comment replies: sets DocumentComment.parentId once every comment is copied. Returns how many were linked.
export async function linkCommentParents(ctx: MigrationContext): Promise<number> {
  const t = SOURCE_DOCS_MORE.DocumentComment;
  const found = await ctx.source.readTable({ table: t.table, columns: [t.cols.id, t.cols.parentId], notNull: [t.cols.parentId] });
  const rows = found.map((r) => ({ id: String(r[t.cols.id]), parent: String(r[t.cols.parentId]) }));
  const copied = ctx.copied.get("DocumentComment");
  const comment = delegateFor(ctx, "DocumentComment");
  let linked = 0;
  for (const row of rows) {
    const id = copied?.get(row.id);
    const parentId = copied?.get(row.parent);
    if (id === undefined || parentId === undefined) continue;
    if (!ctx.dryRun) await comment.update({ where: { id }, data: { parentId } });
    linked += 1;
  }
  return linked;
}
