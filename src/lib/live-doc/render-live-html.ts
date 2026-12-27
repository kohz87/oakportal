import { cutTableGoesOn } from "@/lib/templates/block-look/cut-table-goes-on";
import { joinCutTables } from "@/lib/templates/block-look/join-cut-tables";
import { joinRepeatedTables } from "@/lib/templates/block-look/join-repeated-tables";
import { settleCutTables } from "@/lib/templates/block-look/settle-cut-tables";
import { settleMeetings } from "@/lib/templates/block-look/settle-meetings";
import { firstPrintedBlock } from "@/lib/templates/first-printed-block";
import { followLetter } from "@/lib/templates/letter/follow-letter";
import { letterRule } from "@/lib/templates/letter/letter-rule";
import { numberDocument } from "@/lib/templates/numbering/number-document";
import { renderNode } from "@/lib/templates/render-node";
import type { RenderContext } from "@/lib/templates/render-types";
import { placeSignatures } from "@/lib/templates/signatures/place-signatures";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LiveDocument } from "./live-document";
import { liveFieldTexts } from "./live-field-texts";
import { liveBlockOwner } from "./live-block-owner";
import { livePieces } from "./live-pieces";
import { liveSectionNodes } from "./live-section-nodes";
import type { IdNumbers } from "./printed-live-value";

// The printed text of a live document: the same HTML the template gave, with today's values, numbers and page breaks. Text is never read for
// {{fields}} here, so braces somebody typed print as typed. ID numbers print masked unless their full ones are given. A person's copy prints as
// the repeated section it came from: references to that section find the first copy, and each signature block is that person's.
export function renderLiveHtml({ doc, state }: LiveDocument, idNumbers: IdNumbers = new Map()): string {
  // Numbers, values and signature blocks go by the node, so every place needs a node of its own.
  const own = JSON.parse(JSON.stringify(doc)) as TiptapNode;
  const pieces = livePieces({ doc, state }, own, idNumbers);
  const blocks = pieces.flatMap(({ expanded }) => expanded.map(({ node }) => node));
  joinRepeatedTables(pieces.flatMap(({ copy, expanded }) => expanded.map(({ node }, index) => ({ node, owner: copy?.person ?? null, of: copy && copy.section + ":" + index }))));
  const goesOn = cutTableGoesOn(blocks);
  settleCutTables(blocks, goesOn);
  settleMeetings(blocks);
  const numbers = numberDocument(pieces.map(({ section, expanded }) => ({ id: section?.id ?? null, numbered: section?.numbered === true, numberStop: section?.numberStop, blocks: expanded.map((block) => block.node) })));
  const follows = letterRule(doc, { doc, state }) === "now";
  const printed = new Set(pieces.map(({ section }) => section?.id));
  const ctx: RenderContext = {
    mode: "source",
    partials: new Map(),
    sections: new Map(liveSectionNodes({ doc, state }).map(({ attrs: { id, title } }) => [id, { title, on: printed.has(id) }])),
    numbers,
    follows,
    pageBreaks: new Set(pieces.flatMap(({ section, expanded }) => (section?.pageBreakBefore ? (firstPrintedBlock(expanded, numbers) ?? []) : []))),
    fields: liveFieldTexts(own, state, idNumbers),
    ...(state.agreement ? { agreement: state.agreement } : {}),
    signatures: placeSignatures(pieces, (person) => liveBlockOwner(state, person)),
  };
  const html = joinCutTables(pieces.flatMap(({ expanded }) => expanded.map(({ node, scope }) => ({ node, html: renderNode(node, scope, ctx) }))), goesOn, ctx.pageBreaks);
  return follows ? followLetter(html) : html;
}
