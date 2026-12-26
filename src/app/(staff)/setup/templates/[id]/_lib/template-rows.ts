import type { EditorState } from "@tiptap/pm/state";
import type { SectionRowData } from "@/components/sections/section-row-data";
import { linkLines } from "@/components/editor/link-lines";
import { pieceRanges } from "@/components/editor/piece-ranges";
import { SECTION_VIEW } from "@/components/editor/section-view";
import { templateNumbers } from "@/components/editor/template-numbers";
import { libraryLink } from "@/lib/templates/library/library-link";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import { describeSectionUse } from "@/lib/templates/sections/describe-section-use";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LibrarySection } from "@/server/templates/library/list-library-sections";

// link: the section of the library whose wording it follows, by reference name. links: every one its text takes in, also among words of its own.
export type TemplateRow = SectionRowData & { attrs: SectionAttrs; node: TiptapNode; link: string | null; links: string[] };

// The sections of the template in the editor, as its list shows them. Its text is the only place they are kept.
export function templateRows(state: EditorState, library: readonly LibrarySection[]): TemplateRow[] {
  const numbers = templateNumbers(state.doc, SECTION_VIEW.getState(state)?.words ?? new Map());
  const lines = linkLines(state.doc);
  const known = new Map(library.map((one) => [one.name, one]));
  return pieceRanges(state.doc).flatMap(({ attrs, from, to }) => {
    if (!attrs) return [];
    const node = state.doc.nodeAt(from)!.toJSON() as TiptapNode;
    const link = libraryLink(node, (name) => known.get(name)?.heading ?? null);
    const number = numbers.sections.get(attrs.id);
    const kind = attrs.numbered ? SECTION_KINDS.resolution.label : link !== null && known.get(link)?.kind === "scope" ? SECTION_KINDS.scope.label : "";
    const off = attrs.use === "off" ? (kind ? "off" : "Off") : "";
    // What else decides whether and for whom it prints.
    const [, ...rest] = describeSectionUse(attrs, ruleFieldLabel).split(" · ");
    return [
      {
        id: attrs.id,
        name: sectionLabel(attrs.title),
        number: number ? number + "." : null,
        about: [kind, off, ...rest].filter(Boolean).join(", "),
        always: attrs.use === "required",
        on: attrs.use !== "off",
        attrs,
        node,
        link,
        links: lines.flatMap((line) => (line.from >= from && line.to <= to ? [line.name] : [])),
      },
    ];
  });
}
