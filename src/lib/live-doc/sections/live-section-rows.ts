import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import { numberDocument } from "@/lib/templates/numbering/number-document";
import { repeatText } from "@/lib/templates/repeats/repeat-text";
import { isAddedSection } from "@/lib/templates/sections/is-added-section";
import { groupAttrs } from "@/lib/templates/sections/parts/group-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { titleOfText } from "@/lib/templates/sections/title-of-text";
import type { SectionNode } from "@/lib/templates/sections/sectioned-doc-schema";
import type { LiveDocument } from "../live-document";
import { liveSectionNodes } from "../live-section-nodes";
import { copyOwner } from "../people/copy-owner";
import { textSectionAttrs } from "../text-section-attrs";
import { sectionGroups } from "./section-groups";
import { sectionRuleReason } from "./section-rule-reason";
import { wrapWholeText } from "./wrap-whole-text";

// One section as the list of a document shows it. added: it was added to this document, so it can be taken out again.
export type LiveSectionRow = { id: string; name: string; number: string | null; about: string; always: boolean; on: boolean; added: boolean };

// The sections of a document in the order they print, those that are off too, with the numbers of what prints. Text of the template that stands beside its sections is one that always prints, by its
// first words.
export function liveSectionRows(document: LiveDocument): LiveSectionRow[] {
  const live = wrapWholeText(document);
  const { doc, state } = live;
  const nodes = new Map(liveSectionNodes(live).map((node) => [node.attrs.id, node]));
  const printed = (doc.content ?? []).map((node) => {
    const { id } = (node as SectionNode).attrs;
    const { numbered, numberStop } = (copyOwner(state, id)?.pattern ?? (node as SectionNode)).attrs;
    return { id: copyOwner(state, id)?.pattern.attrs.id ?? id, numbered, numberStop, blocks: node.content ?? [] };
  });
  const numbers = numberDocument(printed).sections;
  return sectionGroups(state, textSectionAttrs(doc)).map(([id, ...parts]) => {
    const { attrs, content } = nodes.get(id!)!;
    const { on, by } = state.sections[id!]!;
    const number = numbers.get(id!);
    const kind = attrs.numbered ? SECTION_KINDS.resolution.label : "";
    // For whom the words under its heading print.
    const each = parts.length > 0 ? repeatText(groupAttrs([attrs, ...parts.map((one): SectionAttrs => nodes.get(one)!.attrs)])) : null;
    return {
      id: id!,
      name: attrs.title.trim() ? sectionLabel(attrs.title) : titleOfText(content ?? []) || "Text",
      number: number ? number + "." : null,
      // The rule that decided it stands alone, so that it is one short line.
      about: sectionRuleReason(attrs, state.sections[id!]!, state) || [kind, on ? "" : kind ? "off" : "Off", each ?? ""].filter(Boolean).join(", "),
      always: by === "required",
      on,
      added: isAddedSection(id!),
    };
  });
}
