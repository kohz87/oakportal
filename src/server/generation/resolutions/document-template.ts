import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { missingSectionsText } from "@/lib/templates/gone/missing-sections-text";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import type { PartialMap } from "@/lib/templates/render-types";
import { hasResolutionSlot } from "@/lib/templates/resolutions/has-resolution-slot";
import { resolutionsUnder } from "@/lib/templates/resolutions/resolutions-under";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { resolutionsToText } from "@/lib/templates/resolutions/resolutions-to-text";
import { startResolutions } from "@/lib/templates/resolutions/start-resolutions";
import { switchedByPlace } from "@/lib/templates/resolutions/switched-by-place";
import type { SectionTicks } from "@/lib/templates/sections/decide-sections";
import type { DocumentSections } from "@/lib/templates/sections/document-sections-schema";
import { listSections } from "@/lib/templates/sections/list-sections";
import { keepOldSwitches } from "@/lib/templates/sections/parts/keep-old-switches";
import { arrangeTemplate } from "../added/arrange-template";
import type { BatchTemplate } from "../sections/load-batch-templates";
import { findMissingSections } from "../sections/find-missing-sections";
import type { TellProblem } from "../setup/tell-problem";
import { composeBatchTemplate, type ComposedTemplate } from "./compose-batch-template";

// list: null for a template that has no place for resolutions. leftOut: the standard clauses a Word template starts with, by their headings: a Word file cannot take them in, so its
// document starts without them and the page says so. master: the shared values, for a Word template with its resolutions as the text it takes them in.
export type DocumentTemplate = ComposedTemplate & { leftOut: string[]; list: ResolutionList | null; master: Record<string, string> };

// The template of one document, which is its own once it has resolutions. own: the list made for this document; without one the text given for them counts (master), and then the
// template's own list. A document that is started already gives own and no preset, so nothing that changed since comes into it.
// evenBinned: the sections in the recycle bin count too, for a batch that was started before.
// A section it prints that is missing stops the batch by name, or with tell is told: this is the one way to a document's template, so none is ever made with a notice in the place of its words.
// sections: their order in this document and those added to it.
// ticks: what somebody chose for the sections of the template itself; a draft from before the list may have its place for resolutions switched off, and one from before a
// heading and its words were one section may have switched only one of them (keep-old-switches.ts).
export async function documentTemplate(ctx: Ctx, input: { template: BatchTemplate; own?: ResolutionList; master: Readonly<Record<string, string>>; preset: unknown; partials: PartialMap; ticks?: SectionTicks; sections?: DocumentSections; evenBinned?: boolean }, tell?: TellProblem): Promise<DocumentTemplate> {
  const { own, preset, partials } = input;
  const text = isTiptapNode(input.template.contentJson) ? keepOldSwitches(input.template.contentJson, input.ticks ?? {}, input.sections?.order) : null;
  const template = text === null || text === input.template.contentJson ? input.template : { ...input.template, contentJson: text, sections: listSections(text) };
  const master = { ...input.master };
  const word = isOakDocTemplate(template.contentJson);
  const whole = async (composed: DocumentTemplate): Promise<DocumentTemplate> => {
    const arranged = { ...composed, ...(await arrangeTemplate(ctx, composed, input.sections, tell, input.evenBinned)) };
    // Its place for resolutions may be gone by now: a document remembers where it stood.
    const made = { ...arranged, template: { ...arranged.template, resolutionsUnder: resolutionsUnder(template.contentJson) } };
    const missing = await findMissingSections(ctx, made.template.contentJson, made.partials, { ...Object.fromEntries(made.off.map((id) => [id, false])), ...input.ticks });
    if (missing.length === 0) return made;
    const message = missingSectionsText(template.name, missing);
    if (!tell) throw new ValidationError(message);
    tell({ templateId: template.id, message, text: true });
    return made;
  };
  if (!(word ? template.uses.some((use) => use.key === RESOLUTIONS_TEXT_KEY) : hasResolutionSlot(template.contentJson))) return whole({ template, partials, off: [], problems: {}, clauses: [], leftOut: [], list: null, master });
  const given = startResolutions({ own, text: master[RESOLUTIONS_TEXT_KEY] ?? "", preset });
  const start = own ? given : switchedByPlace(given, template.sections, input.ticks ?? {});
  const clauses = word && !own ? start.items.filter((item) => item.kind === "PARTIAL") : [];
  const list = clauses.length > 0 ? { ...start, items: start.items.filter((item) => item.kind !== "PARTIAL") } : start;
  const made = await composeBatchTemplate(ctx, template, list, partials, tell, input.evenBinned);
  // The list stands for the text from here on, an empty one too: what was taken out never comes back.
  delete master[RESOLUTIONS_TEXT_KEY];
  const written = word ? resolutionsToText(list) : "";
  return whole({ ...made, list, leftOut: clauses.map(({ heading }) => heading || "Without a heading"), master: written === "" ? master : { ...master, [RESOLUTIONS_TEXT_KEY]: written } });
}
