import { blockText } from "@/lib/templates/block-text";
import { listPieces } from "@/lib/templates/sections/list-pieces";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { OAK_SECTION } from "@/lib/templates/sections/oak-node-schemas";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { putResolutionText } from "./put-resolution-text";
import type { ResolutionItem } from "./resolution-list-schema";
import { resolutionTextBlocks } from "./resolution-text-blocks";

const HEADING = "resolution.heading";
const WORDING = "resolution.wording";

type Chunk = { attrs: SectionNode["attrs"] | null; blocks: readonly TiptapNode[] };

// One resolution as sections of its document. The first has the number, the heading and the wording's first text, as the template's own section for resolutions (pattern) lays them
// out; a list or a condition in the clause is a section after it, without a number. keep takes text of a clause and gives the line that stands for it. A clause that cannot be
// read leaves the heading alone, and its problem is told by whoever read it.
export function resolutionSections(pattern: SectionNode, item: ResolutionItem, clause: TiptapNode | null, prefix: string, keep: (blocks: readonly TiptapNode[], at: number) => TiptapNode): SectionNode[] {
  // Whether a section of a clause says no more than its text: it always prints, once, where it stands.
  const isPlain = ({ use, repeat, pageBreakBefore }: SectionNode["attrs"]) => use === "required" && repeat === null && !pageBreakBefore;
  const chunks: Chunk[] = [];
  for (const { section, blocks } of clause ? listPieces(clause) : []) {
    const attrs = section && !isPlain(section.attrs) ? section.attrs : null;
    const last = chunks.at(-1);
    if (!attrs && last && !last.attrs) last.blocks = [...last.blocks, ...blocks];
    else chunks.push({ attrs, blocks });
  }
  const first = chunks[0] && !chunks[0].attrs ? chunks.shift()! : null;
  const headed = putResolutionText(pattern, HEADING, item.heading);
  const token = new RegExp("\\{\\{\\s*" + WORDING.replace(".", "\\.") + "\\s*\\}\\}");
  const blocks = headed.content ?? [];
  const place = blocks.findIndex((block) => token.test(blockText(block)));
  const like: TiptapNode = blocks[place]?.type === "paragraph" ? blocks[place] : { type: "paragraph" };
  const wording = item.kind === "CUSTOM" ? resolutionTextBlocks(item.body, like) : first ? [keep(first.blocks, 0)] : [];
  // A line that holds nothing else gives way to the wording; other text on it stays before it.
  const around = place < 0 ? null : putResolutionText(blocks[place]!, WORDING, "");
  const content = place < 0 ? [...blocks, ...wording] : [...blocks.slice(0, place), ...(blockText(around!).trim() === "" ? [] : [around!]), ...wording, ...blocks.slice(place + 1)];
  const id = prefix + item.id;
  const title = (item.heading || "Resolution").slice(0, 200);
  // Whether it prints is said by its own switch, also where the place for resolutions is off by default.
  const use = pattern.attrs.rule ? pattern.attrs.use : ("on" as const);
  const { posts: _posts, ...own } = pattern.attrs;
  void _posts;
  return [
    { type: OAK_SECTION, attrs: { ...own, id, title, use, repeat: null }, content: content.length > 0 ? content : [{ type: "paragraph" }] },
    ...chunks.map(({ attrs, blocks: text }, at): SectionNode => ({
      type: OAK_SECTION,
      attrs: { ...(attrs ?? { ...newSectionAttrs("", title, "on"), rule: pattern.attrs.rule }), id: id + "-" + (at + 1), title: attrs?.title || title, use: attrs && attrs.use !== "required" ? attrs.use : use, numbered: false },
      content: [keep(text, at + 1)],
    })),
  ];
}
