import { cutTableGoesOn } from "./block-look/cut-table-goes-on";
import { joinCutTables } from "./block-look/join-cut-tables";
import { joinRepeatedTables } from "./block-look/join-repeated-tables";
import { settleCutTables } from "./block-look/settle-cut-tables";
import { settleMeetings } from "./block-look/settle-meetings";
import { hidesEmptyDetails } from "./empty-details/hides-empty-details";
import { expandBlocks } from "./expand-blocks";
import { firstPrintedBlock } from "./first-printed-block";
import { followLetter } from "./letter/follow-letter";
import { letterRule } from "./letter/letter-rule";
import { readLetter } from "./letter/read-letter";
import { numberDocument } from "./numbering/number-document";
import { renderNode } from "./render-node";
import type { ExpandedBlock, PartialMap, RenderMode, RenderContext, TemplateScope } from "./render-types";
import type { OakDocAgreement } from "./oak-doc/oak-doc-agreement-types";
import { nestedValues } from "./nested-values";
import { listCopies } from "./repeats/list-copies";
import { readRepeatRows } from "./repeats/read-repeat-rows";
import { decideSections, type DecideInput } from "./sections/decide-sections";
import { listPieces } from "./sections/list-pieces";
import { listSections } from "./sections/list-sections";
import { sectionRuleValues } from "./sections/section-rule-values";
import { fieldNames } from "./own-fields/field-names";
import { ownPostRoles } from "./signatures/own-post-roles";
import { placeSignatures } from "./signatures/place-signatures";
import type { TiptapNode } from "./tiptap-types";

// Renders the body of a template document as HTML. In preview mode the data fills the tokens, partial and repeat blocks are
// expanded, and only the sections that are on are printed, numbered and on the page they ask for: by the ticks given, else by their rules and
// defaults. An engagement letter's services, fees and companies come from agreement. A repeated section is printed for each person or resolution of its list. namesBlanks: a field without a value stands under its name; a map says what fields are called when the text doesn't say it itself. In source mode the tokens are kept as written and every section is there, without numbers or page breaks.
export function renderTemplateBody(
  stored: TiptapNode,
  data: Record<string, unknown>,
  partials: PartialMap,
  mode: RenderMode,
  ticks: Pick<DecideInput, "person" | "batch"> = {},
  agreement?: OakDocAgreement,
  namesBlanks: boolean | ReadonlyMap<string, string> = false,
): string {
  const doc = readLetter(stored);
  const isNow = letterRule(doc) === "now";
  const sections = listSections(doc);
  const decisions = decideSections(sections, { ...ticks, values: sectionRuleValues(sections, data) });
  const scope: TemplateScope = { data, aliases: {} };
  const source = mode === "source";
  const copies = source ? [] : listCopies(doc, decisions, (section) => readRepeatRows(section, data));
  const printed = new Set(copies.map(({ section }) => section?.id));
  const ctx: RenderContext = {
    mode,
    partials,
    sections: new Map(sections.map(({ attrs: { id, title } }) => [id, { title, on: source || printed.has(id) }])),
    numbers: numberDocument([]),
    pageBreaks: new Set(),
    fields: new Map(),
    signatures: new Map(),
    ...(agreement && !source ? { agreement } : {}),
    ...(namesBlanks ? { namesBlanks: true, names: namesBlanks === true ? fieldNames(doc, partials) : namesBlanks } : {}),
  };
  const print = (blocks: readonly ExpandedBlock[], numbered: RenderContext, goesOn: ReadonlySet<TiptapNode> = new Set()) =>
    joinCutTables(blocks.map(({ node, scope: own, follows = isNow }) => {
      const html = renderNode(node, own, { ...numbered, follows });
      return { node, html: follows && !source ? followLetter(html) : html };
    }), goesOn, numbered.pageBreaks);
  if (source) return print(listPieces(doc).flatMap((piece) => piece.blocks.map((node) => ({ node, scope }))), ctx);
  // A repeat, a copy for a person or a shared clause gives the same node more than once; each place gets a node of its own, because numbers
  // and signature blocks go by the node.
  const parts = copies.map(({ section, row, blocks }) => ({
    section,
    row,
    expanded: expandBlocks(blocks, row ? { data, aliases: nestedValues(row.values), ...(hidesEmptyDetails(doc) ? { emptyDetails: true as const } : {}) } : scope, ctx).map((block) => ({ ...block, of: block.node, node: ownPostRoles(structuredClone(block.node), section?.repeat) })),
  }));
  joinRepeatedTables(parts.flatMap(({ row, expanded }) => expanded.map(({ node, of }) => ({ node, of, owner: row }))));
  const all = parts.flatMap(({ expanded }) => expanded.map((block) => block.node));
  const goesOn = cutTableGoesOn(all);
  settleCutTables(all, goesOn);
  settleMeetings(all);
  const numbers = numberDocument(parts.map(({ section, expanded }) => ({ id: section?.id ?? null, numbered: section?.numbered === true, numberStop: section?.numberStop, blocks: expanded.map((block) => block.node) })));
  const pageBreaks = new Set(parts.flatMap(({ section, expanded }) => (section?.pageBreakBefore ? (firstPrintedBlock(expanded, numbers) ?? []) : [])));
  return print(parts.flatMap((part) => part.expanded), { ...ctx, numbers, pageBreaks, signatures: placeSignatures(parts) }, goesOn);
}
