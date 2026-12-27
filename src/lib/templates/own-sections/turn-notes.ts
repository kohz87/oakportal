import { joinNames } from "@/lib/labels/join-names";
import { letterRule } from "@/lib/templates/letter/letter-rule";
import { listLetterMarks } from "@/lib/templates/letter/list-letter-marks";
import type { PartialMap } from "@/lib/templates/render-types";
import type { ResolutionClause } from "@/lib/templates/resolutions/resolution-clause";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { SUBJECT_LINE_KEY } from "@/lib/templates/resolutions/subject-line-key";
import { listSections } from "@/lib/templates/sections/list-sections";
import { groupParts } from "@/lib/templates/sections/parts/group-parts";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { sectionRuleText } from "@/lib/templates/sections/section-rule-text";
import { unwrittenSections } from "@/lib/templates/sections/unwritten-sections";
import type { TiptapNode } from "@/lib/templates/tiptap-types";

// What the page of an older template says about it, in sentences: what became sections, which two were joined, which are off, which have no words any more, and what prints or reads differently from here on. Empty when
// nothing was turned. stored: its text before; made: as sections; library: the wording there is.
export function turnNotes({ stored, made, list, clauses, library, wasHtml }: { stored: TiptapNode; made: TiptapNode; list: ResolutionList | null; clauses: ReadonlyMap<string, ResolutionClause>; library: PartialMap; wasHtml: boolean }): string[] {
  if (made === stored && !wasHtml) return [];
  const isPersonQuestion = (one: unknown) => typeof one === "object" && one !== null && (one as { fieldKind?: unknown }).fieldKind === "personField";
  const before = new Set(listSections(stored).map(({ attrs }) => attrs.id));
  const fresh = listSections(made).filter(({ attrs }) => !before.has(attrs.id));
  const names = (all: readonly { attrs: { title: string } }[]) => joinNames([...new Set(all.map(({ attrs }) => sectionLabel(attrs.title)))]);
  const of = (id: string) => fresh.filter(({ attrs }) => new RegExp("^resolution\\d*_" + id + "([-_]\\d+)*$").test(attrs.id));
  const items = (list?.items ?? []).map((item) => ({ item, sections: of(item.id), clause: item.kind === "PARTIAL" ? clauses.get(item.partialId) : undefined }));
  const loose = fresh.filter(({ attrs }) => /^text_\d+$/.test(attrs.id) && attrs.title !== "Empty line");
  const lines: string[] = [];
  if (wasHtml) lines.push("Its text was from before the editor and is one section now. Its words are all here; fonts, sizes and colours are the template's.");
  else {
    if (items.length > 0) lines.push(items.length === 1 ? "Its resolution is a section now." : "Its " + items.length + " resolutions are sections now.");
    if (loose.length > 0) lines.push("Its text outside sections is " + (loose.length === 1 ? "a section" : loose.length + " sections") + " of its own now: " + names(loose) + ".");
  }
  const split = new Set(listSections(stored).flatMap(({ attrs }) => (attrs.partOf ? [] : [attrs.id])));
  const joined = groupParts(listSections(made), ({ attrs }) => attrs).filter(([, ...parts]) => parts.some(({ attrs }) => split.has(attrs.id))).map(([head]) => head);
  if (joined.length > 0) lines.push("One section now, no longer two: " + names(joined) + ". " + (joined.length === 1 ? "Its heading prints" : "Their headings print") + " once, and what stands under " + (joined.length === 1 ? "it" : "them") + " for each person. The paper is the same.");
  const off = items.filter(({ item }) => item.on === false).flatMap(({ sections }) => sections.slice(0, 1));
  if (off.length > 0) lines.push("Off, as before: " + names(off) + ".");
  const lost = unwrittenSections(made, library).filter(({ attrs, why }) => !before.has(attrs.id) && (why === "gone" || attrs.title !== "Empty line"));
  const say = (why: "gone" | "blank", words: string) => {
    const all = lost.filter((one) => one.why === why);
    const it = all.length === 1 ? "it" : "them";
    if (all.length > 0) lines.push(words + names(all) + ". Switch " + it + " off, remove " + it + " or write " + (all.length === 1 ? "its" : "their") + " words here before you publish.");
  };
  say("gone", "No longer in the library: ");
  say("blank", "Without words: ");
  const places = list ? listSections(stored).filter(({ attrs }) => attrs.repeat === "resolutions" && attrs.rule?.field !== SUBJECT_LINE_KEY) : [];
  if (off.length > 0 && places.some(({ attrs }) => attrs.use === "required" && attrs.rule)) lines.push("Prints differently: what is off printed all the same before, and does not any more.");
  const rule = places.find(({ attrs }) => attrs.use !== "required" && attrs.rule)?.attrs.rule;
  if (off.length > 0 && rule) lines.push("What is off has lost its rule (on when " + sectionRuleText(rule, ruleFieldLabel) + "). If you switch it on, set the rule again in its settings.");
  // Text that is a copy: a second one from the same section, or one from a Word file.
  const copies = items.filter(({ item, clause }) => item.kind === "PARTIAL" && clause?.doc && (item.copy || !clause.reference));
  const sized = copies.filter(({ clause }) => letterRule(clause!.doc) !== letterRule(stored) && listLetterMarks(clause!.doc).some((mark) => mark.fontSize != null || mark.fontFamily != null));
  if (sized.length > 0) lines.push("Prints differently: lines with a size of their own in " + names(sized.flatMap(({ sections }) => sections.slice(0, 1))) + " may stand closer or wider.");
  const asked = copies.filter(({ clause }) => clause!.placeholders.some(isPersonQuestion));
  if (asked.length > 0) lines.push("The questions about each person in " + names(asked.flatMap(({ sections }) => sections.slice(0, 1))) + " go by their field names now.");
  return lines;
}
