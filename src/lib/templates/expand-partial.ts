import { expandBlocks } from "./expand-blocks";
import { letterRule } from "./letter/letter-rule";
import { readLetter } from "./letter/read-letter";
import { linkNotice } from "./gone/link-notice";
import { noticeBlock } from "./notice-block";
import type { ExpandedBlock, RenderContext, TemplateScope } from "./render-types";

// The blocks of a section of the library ({{> name}}), expanded in the current scope. One that is missing or stands in itself becomes a notice (find-missing-notices.ts reads it).
export function expandPartial(key: string, scope: TemplateScope, ctx: RenderContext, stack: readonly string[]): ExpandedBlock[] {
  const stored = ctx.partials.get(key);
  if (!stored) return [{ node: noticeBlock(linkNotice(key)), scope }];
  if (stack.includes(key)) return [{ node: noticeBlock("[section inside itself: " + key + "]"), scope }];
  const partial = readLetter(stored);
  const follows = letterRule(partial) === "now";
  return expandBlocks(partial.content ?? [], scope, ctx, [...stack, key]).map((block) => ({ follows, ...block }));
}
