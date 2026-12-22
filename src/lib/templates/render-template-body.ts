import { expandBlocks } from "./expand-blocks";
import { renderNode } from "./render-node";
import type { PartialMap, RenderMode, RenderContext, TemplateScope } from "./render-types";
import { applySections } from "./sections/apply-sections";
import { decideSections, type DecideInput } from "./sections/decide-sections";
import { listPieces } from "./sections/list-pieces";
import { listSections } from "./sections/list-sections";
import { sectionRuleValues } from "./sections/section-rule-values";
import type { TiptapNode } from "./tiptap-types";

// Renders the body of a template document as HTML. In preview mode the data fills the tokens, partial and repeat blocks are
// expanded, and only the sections that are on are printed: by the ticks given, else by their rules and defaults. In source mode the tokens
// are kept as written and every section is there.
export function renderTemplateBody(
  doc: TiptapNode,
  data: Record<string, unknown>,
  partials: PartialMap,
  mode: RenderMode,
  ticks: Pick<DecideInput, "person" | "batch"> = {},
): string {
  const sections = listSections(doc);
  const decisions = decideSections(sections, { ...ticks, values: sectionRuleValues(sections, data) });
  const ctx: RenderContext = {
    mode,
    partials,
    sections: new Map(sections.map(({ attrs: { id, title } }, i) => [id, { title, on: mode === "source" || decisions[i]?.on === true }])),
  };
  const scope: TemplateScope = { data, aliases: {} };
  const expanded =
    mode === "preview"
      ? expandBlocks(applySections(doc, decisions).content ?? [], scope, ctx)
      : listPieces(doc).flatMap((piece) => piece.blocks.map((node) => ({ node, scope })));
  return expanded.map((block) => renderNode(block.node, block.scope, ctx)).join("\n");
}
