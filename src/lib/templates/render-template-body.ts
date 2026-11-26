import { expandBlocks } from "./expand-blocks";
import { renderNode } from "./render-node";
import type { PartialMap, RenderMode, RenderContext, TemplateScope } from "./render-types";
import type { TiptapNode } from "./tiptap-types";

// Renders the body of a template document as HTML. In preview mode the data fills the tokens and
// partial and repeat blocks are expanded; in source mode the tokens are kept as written.
export function renderTemplateBody(
  doc: TiptapNode,
  data: Record<string, unknown>,
  partials: PartialMap,
  mode: RenderMode,
): string {
  const ctx: RenderContext = { mode, partials };
  const scope: TemplateScope = { data, aliases: {} };
  const blocks = doc.content ?? [];
  const expanded =
    mode === "preview" ? expandBlocks(blocks, scope, ctx) : blocks.map((node) => ({ node, scope }));
  return expanded.map((block) => renderNode(block.node, block.scope, ctx)).join("\n");
}
