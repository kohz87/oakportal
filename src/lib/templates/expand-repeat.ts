import { expandBlocks } from "./expand-blocks";
import { lookupPath } from "./lookup-path";
import { noticeBlock } from "./notice-block";
import type { ExpandedBlock, RenderContext, TemplateScope } from "./render-types";
import type { TiptapNode } from "./tiptap-types";

// The body of a repeat block, once per item of the list, with the item bound to the alias. An empty
// list renders nothing; a list that is not in the data shows a notice so the gap is visible.
export function expandRepeat(
  body: readonly TiptapNode[],
  listPath: string,
  alias: string,
  scope: TemplateScope,
  ctx: RenderContext,
  stack: readonly string[],
): ExpandedBlock[] {
  const items = lookupPath(scope, listPath);
  if (!Array.isArray(items)) return [{ node: noticeBlock("[missing list: " + listPath + "]"), scope }];
  return items.flatMap((item: unknown) =>
    expandBlocks(body, { data: scope.data, aliases: { ...scope.aliases, [alias]: item } }, ctx, stack),
  );
}
