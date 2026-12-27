import { blockText } from "@/lib/templates/block-text";
import type { Block, Converter } from "./convert-types";
import { isSpareLine } from "./is-spare-line";
import type { SectionPart } from "./section-part";

const MAX_HEADING = 200;

// The parts of a Word file with a numbered heading in capitals that stands right over a list of people ("1. APPOINTMENT OF SECRETARY") cut from the text above it, so that the heading and what prints
// for each person become one section of the list (sections/parts/head-ids.ts). A number typed as text counts too. Any other text over a list stays with its own.
export function cutRepeatHeads(cx: Pick<Converter, "formats">, parts: readonly SectionPart[]): SectionPart[] {
  const isHead = ({ node, list }: Block) => {
    const text = blockText(node).trim();
    const words = text.replace(/^\(?\d{1,3}[.)]\s*/, "");
    return (list?.ordered === true || words !== text) && words.length <= MAX_HEADING && !words.includes("{{") && words === words.toUpperCase() && words !== words.toLowerCase();
  };
  return parts.flatMap((part, at) => {
    const next = parts[at + 1];
    if (part.rule || part.repeat || part.isRoom || !next?.repeat || next.repeat.kind === "resolutions" || next.rule || next.breakBefore) return [part];
    const last = part.blocks.findLastIndex(({ node }) => !isSpareLine(cx, node));
    if (last < 0 || !isHead(part.blocks[last]!)) return [part];
    const head: SectionPart = { ...part, blocks: part.blocks.slice(last), isHead: true };
    return last === 0 ? [head] : [{ ...part, blocks: part.blocks.slice(0, last) }, { ...head, breakBefore: false }];
  });
}
