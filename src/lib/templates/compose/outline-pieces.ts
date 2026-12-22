import { expandClauses } from "@/lib/templates/expand-clauses";
import { readFieldSpecs } from "@/lib/templates/fields/read-field-specs";
import { isBlankBlock } from "@/lib/templates/is-blank-block";
import { isCompanyDerivedKey } from "@/lib/templates/is-company-derived-key";
import type { PartialMap } from "@/lib/templates/render-types";
import { wholeRule } from "@/lib/templates/repeats/whole-rule";
import { repeatAliases } from "@/lib/templates/repeat-aliases";
import { findOpenRepeat } from "@/lib/templates/sections/find-open-repeat";
import { findTemplateDocProblem } from "@/lib/templates/sections/find-template-doc-problem";
import { holdsNodeType } from "@/lib/templates/sections/holds-node-type";
import { holdsOakNode } from "@/lib/templates/sections/holds-oak-node";
import { listPieces } from "@/lib/templates/sections/list-pieces";
import { listRefs } from "@/lib/templates/sections/list-refs";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { REPEAT_ITEM_NAMES } from "@/lib/templates/sections/repeat-item-names";
import { OAK_SECTION, OAK_SIGNATURE } from "@/lib/templates/sections/oak-node-schemas";
import { sectionClause } from "@/lib/templates/sections/section-clause";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { templateFieldRefs } from "@/lib/templates/template-field-refs";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { ComposePiece } from "./compose-types";
import { piecePreview } from "./piece-preview";
import { pieceTitle } from "./piece-title";

export type OutlineInput = { name: string; doc: TiptapNode; placeholders: unknown; clauses: PartialMap; clauseLabel: (name: string) => string };

// The parts of a template that can be picked, in order, with what a person needs to know about each. Blank lines between sections are not
// offered. The browser shows this and the server checks a request against it, so both refuse the same things.
export function outlinePieces({ name, doc, placeholders, clauses, clauseLabel }: OutlineInput): ComposePiece[] {
  const pieces = listPieces(doc);
  const aliases = repeatAliases({ type: "doc", content: expandClauses(doc.content ?? [], clauses) });
  return pieces.flatMap(({ section, blocks }, index): ComposePiece[] => {
    if (!section && blocks.every(isBlankBlock)) return [];
    const content = [...blocks];
    const body: TiptapNode = { type: "doc", content };
    const clause = sectionClause(body);
    const wording = clause === null ? content : (clauses.get(clause)?.content ?? []);
    const title = pieceTitle(section, pieces.length, name);
    const alone: TiptapNode = { type: "doc", content: [section ?? { type: OAK_SECTION, attrs: newSectionAttrs("part", title, "required"), content }] };
    const missing = templatePartialKeys(body).filter((key) => !clauses.has(key));
    const rule = section && section.attrs.use !== "required" ? wholeRule(section.attrs) : null;
    const repeat = section?.attrs.repeat ?? null;
    const listed = repeat ? new Set([...aliases, ...REPEAT_ITEM_NAMES[repeat]]) : aliases;
    const keys = [
      ...templateFieldRefs({ type: "doc", content: expandClauses(content, clauses) }, listed).map((ref) => ref.key),
      ...(rule ? [rule.field] : []),
      ...(repeat === "resolutions" ? ["resolution.items"] : []),
    ];
    return [{
      index,
      title,
      preview: piecePreview(wording),
      clause: clause === null ? null : clauseLabel(clause),
      holds: templatePartialKeys({ type: "doc", content: wording }).map(clauseLabel),
      problem:
        missing.length > 0
          ? "It uses the standard clause “" + missing[0] + "”, which can't be found."
          : clause !== null && wording.every(isBlankBlock)
            ? "Its standard clause has no text."
            : (findOpenRepeat(alone) ?? (findTemplateDocProblem(alone) ? "It holds something the editor can't show, so it can't be copied." : null)),
      shareProblem:
        clause !== null
          ? null
          : !section
            ? "Only a section can become a standard clause, so this text is copied."
            : content.every(isBlankBlock)
              ? "It has no text to share, so it is copied."
              : holdsNodeType(body, OAK_SIGNATURE)
                ? "It has a signature block, which a standard clause can't hold, so it is copied."
                : holdsOakNode(body)
                ? "It refers to another section, which a standard clause can't do, so it is copied."
                : null,
      refs: [...new Set(listRefs(body))].map((id) => {
        const at = pieces.findIndex((piece) => piece.section?.attrs.id === id);
        return at === -1 ? { index: null, title: "a deleted section" } : { index: at, title: sectionLabel(pieces[at]!.section!.attrs.title) };
      }),
      fields: readFieldSpecs(placeholders, [...new Set(keys)].filter((key) => !isCompanyDerivedKey(key))),
    }];
  });
}
