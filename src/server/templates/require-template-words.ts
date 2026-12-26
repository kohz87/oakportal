import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ValidationError } from "@/lib/errors";
import { joinNames } from "@/lib/labels/join-names";
import { hasWords } from "@/lib/templates/has-words";
import { notAddableText } from "@/lib/templates/library/not-addable-text";
import { sectionAddStop } from "@/lib/templates/library/section-add-stop";
import { listSections } from "@/lib/templates/sections/list-sections";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { unwrittenSections } from "@/lib/templates/sections/unwritten-sections";
import { templatePartialKeys } from "@/lib/templates/template-partial-keys";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { loadPartialMap } from "./load-partial-map";
import type { TemplateAsSections } from "./template-as-sections";

const LOSES = "This text has no words, and publishing it would delete those the template has. Write its text first. Nothing was changed.";
const KEPT = "The text of this template holds something that can't be edited here, such as a picture, so another text can't be published over it. It prints as before. Make a new template for a new text.";

// Refuses a text that would take away words. before: the template as it is, as sections. One without words never takes the place of one that has some, and none the place of one the editor can't show.
// sections: from the page of the template, where each section that is on must have its words; an empty line that printed before may stay.
export async function requireTemplateWords(ctx: Ctx, doc: TiptapNode, before: TemplateAsSections, sections: boolean, tx: Pick<ScopedTx, "templatePartial" | "documentTemplateVersion">): Promise<void> {
  if (before.kept !== null) throw new ValidationError(KEPT);
  if (!hasWords(doc) && hasWords(before.doc)) throw new ValidationError(LOSES);
  if (!sections) return;
  const lines = new Set(listSections(before.doc).flatMap((one) => (hasWords({ type: "doc", content: one.content }) || one.attrs.numbered ? [] : [one.attrs.id])));
  const found = unwrittenSections(doc, await loadPartialMap(ctx, templatePartialKeys(doc), tx)).filter(({ attrs, why }) => why === "gone" || attrs.numbered || !lines.has(attrs.id));
  if (found.length === 0) return;
  const it = found.length === 1 ? "it" : "them";
  // One that follows a Word file or text from before the editor has words, which print only once it is converted or published.
  const rows = await tx.templatePartial.findMany({ where: { deletedAt: null, name: { in: templatePartialKeys({ type: "doc", content: listSections(doc).filter((one) => found.some(({ attrs }) => attrs.id === one.attrs.id)) }) } }, select: { name: true, displayName: true, category: true, content: true, contentJson: true } });
  const stored = notAddableText(rows.map((row) => ({ label: row.displayName ?? row.name, stop: sectionAddStop({ ...row, isUsed: false }) ?? undefined })));
  throw new ValidationError(joinNames(found.map(({ attrs }) => "“" + sectionLabel(attrs.title) + "”")) + (found.length === 1 ? " has" : " have") + " no words to print: " + (found.every(({ why }) => why === "gone") ? "what " + it + " followed is not in the library any more" : "nothing is written there") + ". " + (stored ? stored + " Or write " : "Write ") + (found.length === 1 ? "its" : "their") + " words, switch " + it + " off or remove " + it + ". Nothing was published.");
}
