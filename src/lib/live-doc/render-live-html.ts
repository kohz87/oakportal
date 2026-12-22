import { firstPrintedBlock } from "@/lib/templates/first-printed-block";
import { numberDocument } from "@/lib/templates/numbering/number-document";
import { renderNode } from "@/lib/templates/render-node";
import type { RenderContext, TemplateScope } from "@/lib/templates/render-types";
import { listPieces } from "@/lib/templates/sections/list-pieces";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LiveDocument } from "./live-document";
import { liveFieldTexts, type IdNumbers } from "./live-field-texts";

// The printed text of a live document: the same HTML the template gave, with today's values, numbers and page breaks. Text is never read for
// {{fields}} here, so braces somebody typed print as typed. ID numbers print masked unless their full ones are given.
export function renderLiveHtml({ doc, state }: LiveDocument, idNumbers?: IdNumbers): string {
  // Numbers and values go by the node, so every place needs a node of its own.
  const own = JSON.parse(JSON.stringify(doc)) as TiptapNode;
  const pieces = listPieces(own).map(({ section, blocks }) => ({
    id: section?.attrs.id ?? null,
    numbered: section?.attrs.numbered === true,
    pageBreakBefore: section?.attrs.pageBreakBefore === true,
    // A section must hold a paragraph; one with nothing else in it was emptied, and prints nothing.
    blocks: section && blocks.length === 1 && blocks[0]!.type === "paragraph" && !blocks[0]!.content?.length ? [] : blocks,
  }));
  const scope: TemplateScope = { data: {}, aliases: {} };
  const numbers = numberDocument(pieces);
  const off = Object.entries(state.sections).flatMap(([id, section]) => (section.on ? [] : [[id, { title: section.parked.attrs.title, on: false }] as const]));
  const on = listPieces(own).flatMap(({ section }) => (section ? [[section.attrs.id, { title: section.attrs.title, on: true }] as const] : []));
  const ctx: RenderContext = {
    mode: "source",
    partials: new Map(),
    sections: new Map<string, { title: string; on: boolean }>([...off, ...on]),
    numbers,
    pageBreaks: new Set(pieces.flatMap((piece) => (piece.pageBreakBefore ? (firstPrintedBlock(piece.blocks.map((node) => ({ node, scope })), numbers) ?? []) : []))),
    fields: liveFieldTexts(own, state, idNumbers),
  };
  return pieces.flatMap((piece) => piece.blocks.map((block) => renderNode(block, scope, ctx))).join("\n");
}
