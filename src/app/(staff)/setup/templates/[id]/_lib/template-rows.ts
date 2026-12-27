import type { EditorState } from "@tiptap/pm/state";
import type { SectionRowData } from "@/components/sections/section-row-data";
import { linkLines } from "@/components/editor/link-lines";
import { pieceRows } from "@/components/editor/piece-rows";
import { SECTION_VIEW } from "@/components/editor/section-view";
import { templateNumbers } from "@/components/editor/template-numbers";
import { libraryLink } from "@/lib/templates/library/library-link";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import { editorFieldNames } from "@/components/editor/fields/editor-field-names";
import { describeSectionUse } from "@/lib/templates/sections/describe-section-use";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { groupAttrs } from "@/lib/templates/sections/parts/group-attrs";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LibrarySection } from "@/server/templates/library/list-library-sections";

// attrs: its settings, with those of what stands under its heading (group-attrs.ts). nodes: the section and its parts as they are stored; node: all of its text as one. link: the section of the library whose wording it follows, by reference name. links: every one its text takes in, also among words of its own.
export type TemplateRow = SectionRowData & { attrs: SectionAttrs; nodes: [SectionNode, ...SectionNode[]]; node: TiptapNode; link: string | null; links: string[] };

// The sections of the template in the editor, as its list shows them. Its text is the only place they are kept.
export function templateRows(state: EditorState, library: readonly LibrarySection[]): TemplateRow[] {
  const words: ReadonlyMap<string, TiptapNode> = SECTION_VIEW.getState(state)?.words ?? new Map();
  const numbers = templateNumbers(state.doc, words);
  const names = editorFieldNames(state.doc, words);
  const lines = linkLines(state.doc);
  const known = new Map(library.map((one) => [one.name, one]));
  return pieceRows(state.doc).map((row): TemplateRow => {
    const nodes = row.map(({ from }) => state.doc.nodeAt(from)!.toJSON() as SectionNode) as [SectionNode, ...SectionNode[]];
    const node: TiptapNode = { ...nodes[0], content: nodes.flatMap(({ content }) => content ?? []) };
    const attrs = groupAttrs(row.map((one) => one.attrs) as [SectionAttrs, ...SectionAttrs[]]);
    const link = libraryLink(node, (name) => known.get(name)?.heading ?? null);
    const number = numbers.sections.get(attrs.id);
    const kind = attrs.numbered ? SECTION_KINDS.resolution.label : link !== null && known.get(link)?.kind === "scope" ? SECTION_KINDS.scope.label : "";
    const off = attrs.use === "off" ? (kind ? "off" : "Off") : "";
    // What else decides whether and for whom it prints.
    const [, ...rest] = describeSectionUse(attrs, (key) => names.get(key) ?? ruleFieldLabel(key)).split(" · ");
    return {
      id: attrs.id,
      name: sectionLabel(attrs.title),
      number: number ? number + "." : null,
      about: [kind, off, ...rest].filter(Boolean).join(", "),
      always: attrs.use === "required",
      on: attrs.use !== "off",
      attrs,
      nodes,
      node,
      link,
      links: lines.flatMap((line) => (row.some(({ from, to }) => line.from >= from && line.to <= to) ? [line.name] : [])),
    };
  });
}
