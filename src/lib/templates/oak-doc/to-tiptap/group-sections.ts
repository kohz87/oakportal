import { isBlankBlock } from "@/lib/templates/is-blank-block";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { repeatListTag } from "@/lib/templates/repeats/repeat-list-tag";
import { OAK_SECTION, type SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { trimTitle } from "@/lib/templates/sections/trim-title";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { addNote } from "./add-note";
import { convertCondition } from "./convert-condition";
import type { Block, Converter } from "./convert-types";
import { listNodes } from "./list-nodes";
import { nameOfBlocks } from "./name-of-blocks";
import { sameCondition } from "./same-condition";

type Part = Pick<Block, "rule" | "repeat"> & { breakBefore: boolean; blocks: Block[] };

// The blocks as sections: a new one wherever the condition, the list or the page changes. Blank lines between two sections only made room
// and are left out. A document with none of these stays plain text without sections. Also says which list each repeated section is for.
export function groupSections(cx: Converter, blocks: readonly Block[], makeId: () => string): { content: TiptapNode[]; repeats: Record<string, string> } {
  const parts: Part[] = [];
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
  const kept: Part[] = [];
  let carried = false;
  for (const part of parts) {
    if (!part.rule && !part.repeat && part.blocks.every(({ node }) => isBlankBlock(node))) carried ||= part.breakBefore;
    else {
      kept.push({ ...part, breakBefore: part.breakBefore || carried });
      carried = false;
    }
  }
  const lists = new Map<string, Part>();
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
  const content = kept.map((part): TiptapNode => {
    const id = makeId();
    if (part.repeat) repeats[id] = part.repeat.tag;
    const setting = part.rule ? convertCondition(part.rule, part.repeat?.kind ?? null) : null;
    return {
      type: OAK_SECTION,
      attrs: {
        ...newSectionAttrs(id, part.repeat ? trimTitle(part.repeat.name) : nameOfBlocks(part.blocks), setting?.use ?? "required"),
        rule: setting?.rule ?? null,
        numbered: part.repeat?.kind === "resolutions",
        pageBreakBefore: part.breakBefore,
        repeat: part.repeat?.kind ?? null,
      },
      content: listNodes(part.blocks),
    };
  });
  // Two lists of the same people that follow one another print one after the other, not person by person: a blank line keeps them apart.
  const apart = content.flatMap((node, index): TiptapNode[] => {
    const [a, b] = [kept[index - 1]?.repeat, kept[index]!.repeat];
    const together = a && b && a.id !== b.id && repeatListTag(content[index - 1]!.attrs as SectionAttrs) === repeatListTag(node.attrs as SectionAttrs);
    return together ? [{ type: "paragraph" }, node] : [node];
  });
  return { content: apart, repeats };
}
