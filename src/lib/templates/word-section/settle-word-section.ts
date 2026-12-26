import type { ConvertedOakDoc } from "@/lib/templates/oak-doc/to-tiptap/convert-oak-doc";
import { holdsOakNode } from "@/lib/templates/sections/holds-oak-node";
import { isSectionNode } from "@/lib/templates/sections/is-section-node";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { sectionHoldsText } from "./section-holds-text";
import { wordNoteReason } from "./word-note-reason";

const SERVICE_FIELD = /^service\.(?:familyName|variantName|cadence|startDate|endDate|entityNames|fields\.\w+)$/;

// A converted Word file as the wording of a library section, which has no page and no sections of its own, or in words why it cannot be one. isScope: it is a scope of work, where only the
// details of its service are filled in. changes: what prints otherwise than in Word.
export function settleWordSection({ doc, fields, notes }: Pick<ConvertedOakDoc, "doc" | "fields" | "notes">, isScope: boolean): { doc: TiptapNode; changes: string[] } | { problem: string } {
  const left = wordNoteReason(notes);
  if (left) return { problem: sectionHoldsText(left) };
  let hasLostPage = false;
  // The converter makes a section wherever a page starts; that alone needs none.
  const content = (doc.content ?? []).flatMap((node) => {
    if (!isSectionNode(node) || node.attrs.rule || node.attrs.repeat || node.attrs.use !== "required") return [node];
    if (node.attrs.pageBreakBefore) hasLostPage = true;
    return node.content ?? [];
  });
  const section = content.find(isSectionNode);
  if (section) return { problem: sectionHoldsText(section.attrs.repeat ? "a part that repeats for each person" : "a condition") };
  if (holdsOakNode(content)) return { problem: sectionHoldsText("a place to sign, or what an agreement lists") };
  const other = isScope ? [...new Set(fields.map(({ key }) => key))].filter((key) => !SERVICE_FIELD.test(key)) : [];
  if (other.length > 0) return { problem: "Its Word file asks for " + other.slice(0, 3).map((key) => "“" + ruleFieldLabel(key) + "”").join(", ") + (other.length > 3 ? " and " + (other.length - 3) + " more" : "") + ". A scope of work can only fill in details of its own service." };
  const said = notes.filter((note) => note.part === "changed" || note.code === "page-break").map(({ what }) => what);
  return { doc: { type: "doc", content }, changes: [...new Set(hasLostPage ? [...said, "A page no longer starts anew inside this text."] : said)] };
}
