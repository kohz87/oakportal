import type { LiveDocument } from "@/lib/live-doc/live-document";
import { liveSectionNodes } from "@/lib/live-doc/live-section-nodes";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import { partIdOf } from "@/lib/templates/sections/parts/part-id-of";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { DocumentAt } from "./document-at";
import { ownAnswers } from "./own-answers";
import { setOwnDocument } from "./set-own-document";
import type { WizardState } from "./wizard-types";

const MAX_WORDING = 20_000;

// The batch where a section of the library that cannot be put in any more (piece: it, as this document has it) is one of this document's own instead, with the same words, questions and place. Null when it
// is more than words: printed for each of a list of people, with a place to sign or an agreement in it, or longer than one somebody writes here.
export function keepAsOwn(state: WizardState, at: DocumentAt, piece: LiveDocument): WizardState | null {
  const [node] = liveSectionNodes(piece);
  const mine = ownAnswers(state.own, at);
  if (!node || !mine.sections || node.attrs.repeat !== null || mine.sections.order.includes(partIdOf(node.attrs.id))) return null;
  let isMore = false;
  const text = (one: TiptapNode): string => {
    if (one.type === "text") return one.text ?? "";
    if (one.type === "hardBreak") return "\n";
    if (one.type === "oakField" && !one.attrs?.person) return "{{" + String(one.attrs?.key) + "}}";
    if (!one.content && !["paragraph", "heading"].includes(one.type)) isMore = true;
    return (one.content ?? []).map(text).join(one.content?.some(({ type }) => ["text", "oakField", "hardBreak"].includes(type)) ? "" : "\n");
  };
  const wording = (node.content ?? []).map(text).join("\n");
  if (isMore || wording.trim() === "" || wording.length > MAX_WORDING) return null;
  const own = { name: sectionLabel(node.attrs.title), category: node.attrs.numbered ? SECTION_KINDS.resolution.category : SECTION_KINDS.ordinary.category, wording, use: "on" as const };
  const added = mine.sections.added.map((one) => (one.id === node.attrs.id ? { id: one.id, own } : one));
  return { ...state, own: setOwnDocument(state.own, at, { ...mine, sections: { ...mine.sections, added } }) };
}
