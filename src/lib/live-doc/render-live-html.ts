import { isEmptiedLine } from "./is-emptied-line";
import { settleCutTables } from "@/lib/templates/block-look/settle-cut-tables";
import { settleMeetings } from "@/lib/templates/block-look/settle-meetings";
import { firstPrintedBlock } from "@/lib/templates/first-printed-block";
import { followLetter } from "@/lib/templates/letter/follow-letter";
import { letterRule } from "@/lib/templates/letter/letter-rule";
import { numberDocument } from "@/lib/templates/numbering/number-document";
import { renderNode } from "@/lib/templates/render-node";
import type { RenderContext } from "@/lib/templates/render-types";
import { listPieces } from "@/lib/templates/sections/list-pieces";
import { placeSignatures } from "@/lib/templates/signatures/place-signatures";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LiveDocument } from "./live-document";
import { liveFieldTexts } from "./live-field-texts";
import { liveScope } from "./live-scope";
import { liveSectionNodes } from "./live-section-nodes";
import { copyOwner } from "./people/copy-owner";
import { personSignKey } from "./people/person-sign-key";
import type { IdNumbers } from "./printed-live-value";

// The printed text of a live document: the same HTML the template gave, with today's values, numbers and page breaks. Text is never read for
// {{fields}} here, so braces somebody typed print as typed. ID numbers print masked unless their full ones are given. A person's copy prints as
// the repeated section it came from: references to that section find the first copy, and each signature block is that person's.
export function renderLiveHtml({ doc, state }: LiveDocument, idNumbers: IdNumbers = new Map()): string {
  // Numbers, values and signature blocks go by the node, so every place needs a node of its own.
  const own = JSON.parse(JSON.stringify(doc)) as TiptapNode;
  const pieces = listPieces(own).map(({ section, blocks: all }) => {
    const owner = section && copyOwner(state, section.attrs.id);
    const { scope, row } = liveScope(state, owner, idNumbers);
    // A section must hold a paragraph; one with nothing else in it was emptied, and prints nothing. Not a line to sign on, nor room that is there on purpose (is-emptied-line.ts).
    const blocks = section && all.length === 1 && isEmptiedLine(all[0]!) ? [] : all;
    return { section: owner?.pattern.attrs ?? section?.attrs ?? null, row, expanded: blocks.map((node) => ({ node, scope })) };
  });
  settleCutTables(pieces.flatMap(({ expanded }) => expanded.map(({ node }) => node)));
  settleMeetings(pieces.flatMap(({ expanded }) => expanded.map(({ node }) => node)));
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
    signatures: placeSignatures(pieces, (person) => {
      const found = person && state.people[person.list]?.find((one) => one.key === person.key);
      return found?.other ? personSignKey(found) : null;
    }),
  };
  const html = pieces.flatMap(({ expanded }) => expanded.map(({ node, scope }) => renderNode(node, scope, ctx))).join("\n");
  return follows ? followLetter(html) : html;
}
