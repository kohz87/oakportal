import { expandBlocks } from "./expand-blocks";
import { noticeBlock } from "./notice-block";
import type { ExpandedBlock, RenderContext, TemplateScope } from "./render-types";

// The blocks of a partial, expanded in the current scope. A missing or self-referencing partial becomes a notice.
export function expandPartial(key: string, scope: TemplateScope, ctx: RenderContext, stack: readonly string[]): ExpandedBlock[] {
  const partial = ctx.partials.get(key);
  if (!partial) return [{ node: noticeBlock("[missing partial: " + key + "]"), scope }];
  if (stack.includes(key)) return [{ node: noticeBlock("[partial loop: " + key + "]"), scope }];
  return expandBlocks(partial.content ?? [], scope, ctx, [...stack, key]);
}
