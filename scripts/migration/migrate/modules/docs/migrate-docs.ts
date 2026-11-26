import type { MigrationContext, ModuleResult } from "../../context/types";
import { runSpecs } from "../../engine/run-specs";
import { DOCS_SPECS } from "./docs-specs";
import { linkCommentParents } from "./link-comment-parents";

// Documents: templates, generated documents, the vault, client requests.
export async function migrateDocs(ctx: MigrationContext): Promise<ModuleResult> {
  const result = await runSpecs(ctx, "docs", DOCS_SPECS);
  const linked = await linkCommentParents(ctx);
  const table = result.tables.DocumentComment;
  if (table) result.tables.DocumentComment = { ...table, linkedParents: linked } as typeof table;
  return result;
}
