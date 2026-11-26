import type { MigrationContext } from "../../context/types";
import { delegateFor } from "../../engine/delegate-for";
import { SOURCE_DOCS_MORE } from "../../source-map/source-docs-more";

// Second pass for comment replies: sets DocumentComment.parentId once every comment is copied. Returns how many were linked.
export async function linkCommentParents(ctx: MigrationContext): Promise<number> {
  const t = SOURCE_DOCS_MORE.DocumentComment;
  const rows = await ctx.source.query<{ id: string; parent: string }>(
    `SELECT "${t.cols.id}" AS id, "${t.cols.parentId}" AS parent FROM "${t.table}" WHERE "${t.cols.parentId}" IS NOT NULL`,
  );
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
