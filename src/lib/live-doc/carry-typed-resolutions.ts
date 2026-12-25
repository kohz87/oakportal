import { blockText } from "@/lib/templates/block-text";
import { SUBJECT_LINE_KEY } from "@/lib/templates/resolutions/subject-line-key";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { listFieldNodes } from "./list-field-nodes";
import type { LiveDocument } from "./live-document";
import { liveSectionNodes } from "./live-section-nodes";
import { typedResolutionCopies } from "./typed-resolution-copies";
import { writeOutFields } from "./write-out-fields";

// What somebody wrote where a template has its place for resolutions (mine), as the resolutions made of the same text have it (fresh), by the id of their section: the words
// stay, and what was a field there is written out. The subject line above them goes the same way. Null when something was written that no resolution of fresh is made of, so
// that it is told and never lost in silence.
export function carryTypedResolutions(mine: LiveDocument, fresh: LiveDocument): Map<string, TiptapNode[]> | null {
  const made = new Map(liveSectionNodes(fresh).map((node) => [node.attrs.id, node]));
  const carried = new Map<string, TiptapNode[]>();
  const holds = (block: TiptapNode, key: string) => listFieldNodes(block).some((field) => field.attrs!.key === key);
  const says = (blocks: readonly TiptapNode[]) => blocks.some((block) => blockText(block).trim() !== "");
  for (const { copy, pattern, person, edited, id } of typedResolutionCopies(mine)) {
    if (!edited) continue;
    const values = Object.fromEntries(Object.entries(person.fields).map(([key, { value }]) => [key, value]));
    const target = made.get(id);
    const known = pattern.content ?? [];
    const place = known.findIndex((block) => blockText(block).trim() === "\uFFFC" && holds(block, "resolution.wording"));
    // The wording that is still a field is the text of its resolution, in its paragraphs; a draft that was kept holds no value of it.
    const wording = target && place >= 0 ? (target.content ?? []).slice(place, (target.content ?? []).length - (known.length - place - 1)) : [];
    const blocks = (copy.content ?? []).flatMap((block) => (blockText(block).trim() === "\uFFFC" && holds(block, "wording") && target ? wording : writeOutFields(block, values)));
    if (target) carried.set(id, blocks);
    else if (says(blocks)) return null;
  }
  const subject = liveSectionNodes(mine).find((node): node is SectionNode => node.attrs.rule?.field === SUBJECT_LINE_KEY);
  if (subject && mine.state.sections[subject.attrs.id]!.on) {
    const target = made.get("res0-subject");
    const blocks = (subject.content ?? []).flatMap((block) => writeOutFields(block, { [SUBJECT_LINE_KEY]: target?.attrs.title ?? "" }));
    // Its name holds the start of a long one only (compose-resolutions.ts): that one is as it is made.
    if (target && target.attrs.title.length < 200) carried.set("res0-subject", blocks);
    else if (!target && says(blocks)) return null;
  }
  return carried;
}
