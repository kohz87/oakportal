import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import { OAK_SECTION } from "@/lib/templates/sections/oak-node-schemas";
import { trimTitle } from "@/lib/templates/sections/trim-title";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { addNote } from "./add-note";
import { convertCondition } from "./convert-condition";
import type { Block, Converter } from "./convert-types";
import { isSpareLine } from "./is-spare-line";
import { listNodes } from "./list-nodes";
import { nameOfBlocks } from "./name-of-blocks";
import { sameCondition } from "./same-condition";
import type { SectionPart } from "./section-part";
import { cutRepeatHeads } from "./cut-repeat-heads";

// The blocks as sections: a new one wherever the condition, the list or the page changes. Blank lines between two sections stay, in the
// text beside them that always prints. A document with none of these stays plain text without sections. A numbered heading right over a list of people is one section of the list with it (cut-repeat-heads.ts). Also says which list each repeated section is for.
export function groupSections(cx: Converter, blocks: readonly Block[], makeId: () => string): { content: TiptapNode[]; repeats: Record<string, string> } {
  const parts: SectionPart[] = [];
  for (const [index, block] of blocks.entries()) {
    const before = blocks[index - 1];
    const last = parts.at(-1);
    const same = last !== undefined && last.repeat?.id === block.repeat?.id && sameCondition(last.rule, block.rule);
    let breaks = block.breakBefore || (before?.breakAfter ?? false);
    cx.place = block.place;
    if (breaks && ((same && block.repeat) || (!block.breakBefore && !same && (before?.rule || before?.repeat)))) {
      addNote(cx, "missing", "page-break", "A page break here belongs to text that repeats or has a condition. It is gone.");
      breaks = false;
    }
    if (same && !breaks) last.blocks.push(block);
    else parts.push({ rule: block.rule, repeat: block.repeat, breakBefore: breaks && parts.length > 0, blocks: [block] });
  }
  if (!parts.some((part) => part.rule || part.repeat || part.breakBefore)) return { content: listNodes(blocks), repeats: {} };
  const whole: SectionPart[] = [];
  let carried = false;
  for (const part of parts) {
    const isFree = (one: SectionPart | undefined) => one !== undefined && !one.rule && !one.repeat;
    const last = whole.at(-1);
    const isRoom = isFree(part) && part.blocks.every(({ node }) => isSpareLine(cx, node));
    if (isRoom && part.breakBefore) carried = true;
    // Room at the top of a page stays there: it goes with what follows.
    if (isRoom && !part.breakBefore && last && isFree(last)) last.blocks.push(...part.blocks);
    else if (isRoom) {
      const next = parts[parts.indexOf(part) + 1];
      if (next && isFree(next) && !next.breakBefore) next.blocks.unshift(...part.blocks);
      else whole.push({ ...part, breakBefore: false, isRoom: true });
    } else {
      whole.push({ ...part, breakBefore: part.breakBefore || carried });
      carried = false;
    }
  }
  const kept = cutRepeatHeads(cx, whole);
  const lists = new Map<string, SectionPart>();
  for (const part of kept) {
    for (const { list, place } of part.blocks) {
      if (!list?.ordered || !list.list) continue;
      if (lists.has(list.list) && lists.get(list.list) !== part) {
        cx.place = place;
        addNote(cx, "changed", "number-across", "One numbered list runs over several sections. Its numbers are fixed now, so check them when a section is off.");
      }
      lists.set(list.list, part);
    }
  }
  const repeats: Record<string, string> = {};
  let head: string | null = null;
  const content = kept.flatMap((part): TiptapNode[] => {
    // Room between two parts that come and go stands outside them.
    if (part.isRoom) {
      for (const { node } of part.blocks) cx.formats.set(node, { ...cx.formats.get(node)!, isRoom: true });
      return part.blocks.map(({ node }) => node);
    }
    // An empty line that prints on a condition or for each person is room too: a live document would take it for a section somebody emptied.
    if (part.blocks.every(({ node }) => isSpareLine(cx, node))) for (const { node } of part.blocks) if (cx.formats.has(node)) cx.formats.set(node, { ...cx.formats.get(node)!, isRoom: true });
    const id = makeId();
    const partOf = head;
    head = part.isHead ? id : null;
    if (part.repeat) repeats[id] = part.repeat.tag;
    const setting = part.rule ? convertCondition(part.rule, part.repeat?.kind ?? null) : null;
    return [{
      type: OAK_SECTION,
      attrs: {
        ...newSectionAttrs(id, part.repeat ? trimTitle(part.repeat.name) : nameOfBlocks(part.blocks), setting?.use ?? "required"),
        rule: setting?.rule ?? null,
        numbered: part.repeat?.kind === "resolutions",
        pageBreakBefore: part.breakBefore,
        repeat: part.repeat?.kind ?? null,
        ...(part.repeat?.kind === "resolutions" ? { numberStop: true } : {}),
        ...(part.repeat?.posts ? { posts: part.repeat.posts } : {}),
        ...(partOf ? { partOf } : {}),
      },
      content: listNodes(part.blocks),
    }];
  });
  // Two lists of the same people that follow one another print one after the other, not person by person: a blank line keeps them apart.
  const listOf = (node: TiptapNode | undefined) => (node && isSectionNode(node) && node.attrs.repeat ? repeatListTag(node.attrs) : null);
  const refs = kept.filter((part) => part.isRoom !== true).map((part) => part.repeat?.id);
  let place = -1;
  const apart = content.flatMap((node, index): TiptapNode[] => {
    if (!isSectionNode(node)) return [node];
    place += 1;
    const isOther = listOf(node) !== null && listOf(node) === listOf(content[index - 1]) && refs[place] !== refs[place - 1];
    if (!isOther) return [node];
    cx.place = "Near “" + String(node.attrs.title) + "”";
    addNote(cx, "changed", "repeat-apart", "Two lists of the same people stand right after one another. There is a blank line between them now, which keeps them apart.");
    return [{ type: "paragraph" }, node];
  });
  return { content: apart, repeats };
}
