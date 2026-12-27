import type { Node as ProseNode } from "@tiptap/pm/model";
import { NAMED_AGREEMENT } from "@/lib/templates/agreement/named-agreement";
import { blockLine } from "@/lib/templates/block-line";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import { nameMissingFields } from "@/lib/templates/name-missing-fields";
import { editorFieldNames } from "../fields/editor-field-names";
import { EACH_CLOSE_LINE, EACH_OPEN_LINE, PARTIAL_LINE } from "@/lib/templates/placeholder-token";
import { renderTemplateBody } from "@/lib/templates/render-template-body";
import { OAK_SECTION, type SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { PrintedCopy } from "@/lib/templates/sheets/sheet-types";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { templateNumbers } from "../template-numbers";
import { tagPlaces } from "./tag-places";
import { tagWhole } from "./tag-whole";
import { withRule } from "./with-rule";

// Takes no room and is no letter, but keeps the line from being read as the start or end of a repeat.
const JOINER = String.fromCharCode(0xfeff);

// A template as its editor shows it, printed: each section that is on once, fields under their names, the wording of the library in its place, and the lines of a repeat as they are written.
export function printTemplate(doc: ProseNode, words: ReadonlyMap<string, TiptapNode>, follows: boolean): PrintedCopy {
  const { wordings } = templateNumbers(doc, words);
  const names = editorFieldNames(doc, words);
  let line = 0;
  const settle = (blocks: readonly TiptapNode[]): TiptapNode[] =>
    blocks.flatMap((block) => {
      const text = blockLine(block);
      if (PARTIAL_LINE.test(text)) return tagWhole(wordings[line++] ?? [], block.at!);
      if (!EACH_OPEN_LINE.test(text) && !EACH_CLOSE_LINE.test(text)) return [block];
      return [{ ...block, content: [{ type: "text", text: text.replace("ea", "e" + JOINER + "a") }] }];
    });
  const tagged = withRule(tagPlaces(doc, doc.toJSON() as TiptapNode, 0), follows);
  const content = (tagged.content ?? []).flatMap((node) => {
    if (node.type !== OAK_SECTION) return settle([node]);
    const blocks = settle(node.content ?? []);
    return (node.attrs as SectionAttrs).use === "off" ? [] : [{ ...node, attrs: { ...node.attrs, use: "required", rule: null, repeat: null, posts: null }, content: blocks }];
  });
  return { body: nameMissingFields(renderTemplateBody({ ...tagged, content }, {}, new Map(), "preview", {}, NAMED_AGREEMENT, names), null, names), font: pageLetterOf(tagged) ?? "gelasio", ownNumbers: false };
}
