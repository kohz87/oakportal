import { expandBlocks } from "./expand-blocks";
import { firstPrintedBlock } from "./first-printed-block";
import { numberDocument } from "./numbering/number-document";
import { renderNode } from "./render-node";
import type { ExpandedBlock, PartialMap, RenderMode, RenderContext, TemplateScope } from "./render-types";
import { applySections } from "./sections/apply-sections";
import { decideSections, type DecideInput } from "./sections/decide-sections";
import { listPieces } from "./sections/list-pieces";
import { listSections } from "./sections/list-sections";
import { sectionRuleValues } from "./sections/section-rule-values";
import type { TiptapNode } from "./tiptap-types";

// Renders the body of a template document as HTML. In preview mode the data fills the tokens, partial and repeat blocks are
// expanded, and only the sections that are on are printed, numbered and on the page they ask for: by the ticks given, else by their rules and
// defaults. In source mode the tokens are kept as written and every section is there, without numbers or page breaks.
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
    numbers: numberDocument([]),
    pageBreaks: new Set(),
    fields: new Map(),
  };
  const scope: TemplateScope = { data, aliases: {} };
  const print = (blocks: readonly ExpandedBlock[], numbered: RenderContext) => blocks.map((block) => renderNode(block.node, block.scope, numbered)).join("\n");
  if (mode === "source") return print(listPieces(doc).flatMap((piece) => piece.blocks.map((node) => ({ node, scope }))), ctx);
  // A repeat or a shared clause gives the same node more than once; each place gets a node of its own, because numbers go by the node.
  const parts = listPieces(applySections(doc, decisions)).map(({ section, blocks }) => ({
    id: section?.attrs.id ?? null,
    numbered: section?.attrs.numbered === true,
    pageBreakBefore: section?.attrs.pageBreakBefore === true,
    expanded: expandBlocks(blocks, scope, ctx).map((block) => ({ ...block, node: structuredClone(block.node) })),
  }));
  const numbers = numberDocument(parts.map(({ id, numbered, expanded }) => ({ id, numbered, blocks: expanded.map((block) => block.node) })));
  const pageBreaks = new Set(parts.flatMap(({ pageBreakBefore, expanded }) => (pageBreakBefore ? (firstPrintedBlock(expanded, numbers) ?? []) : [])));
  return print(parts.flatMap((part) => part.expanded), { ...ctx, numbers, pageBreaks });
}
