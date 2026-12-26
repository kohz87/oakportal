import type { Ctx } from "@/lib/ctx/types";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import type { PartialMap } from "@/lib/templates/render-types";
import { hasResolutionSlot } from "@/lib/templates/resolutions/has-resolution-slot";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { resolutionsToText } from "@/lib/templates/resolutions/resolutions-to-text";
import { startResolutions } from "@/lib/templates/resolutions/start-resolutions";
import { switchedByPlace } from "@/lib/templates/resolutions/switched-by-place";
import type { SectionTicks } from "@/lib/templates/sections/decide-sections";
import type { BatchTemplate } from "../sections/load-batch-templates";
import type { TellProblem } from "../setup/tell-problem";
import { composeBatchTemplate, type ComposedTemplate } from "./compose-batch-template";

// list: null for a template that has no place for resolutions. leftOut: the standard clauses a Word template starts with, by their headings: a Word file cannot take them in, so its
// document starts without them and the page says so. master: the shared values, for a Word template with its resolutions as the text it takes them in.
export type DocumentTemplate = ComposedTemplate & { leftOut: string[]; list: ResolutionList | null; master: Record<string, string> };

// The template of one document, which is its own once it has resolutions. own: the list made for this document; without one the text given for them counts (master), and then the
// template's own list. A document that is started already gives own and no preset, so nothing that changed since comes into it.
// evenBinned: the sections in the recycle bin count too, for a batch that was started before.
// ticks: what somebody chose for the sections of the template itself; a draft from before the list may have its place for resolutions switched off.
export async function documentTemplate(ctx: Ctx, input: { template: BatchTemplate; own?: ResolutionList; master: Readonly<Record<string, string>>; preset: unknown; partials: PartialMap; ticks?: SectionTicks; evenBinned?: boolean }, tell?: TellProblem): Promise<DocumentTemplate> {
  const { template, own, preset, partials } = input;
  const master = { ...input.master };
  const word = isOakDocTemplate(template.contentJson);
  if (!(word ? template.uses.some((use) => use.key === RESOLUTIONS_TEXT_KEY) : hasResolutionSlot(template.contentJson))) return { template, partials, off: [], problems: {}, clauses: [], leftOut: [], list: null, master };
  const text = master[RESOLUTIONS_TEXT_KEY] ?? "";
  const given = startResolutions({ own, text, preset });
  const start = own ? given : switchedByPlace(given, template.sections, input.ticks ?? {});
  const clauses = word && !own ? start.items.filter((item) => item.kind === "PARTIAL") : [];
  const list = clauses.length > 0 ? { ...start, items: start.items.filter((item) => item.kind !== "PARTIAL") } : start;
  const made = await composeBatchTemplate(ctx, template, list, partials, tell, input.evenBinned);
  // The list stands for the text from here on, an empty one too: what was taken out never comes back.
  delete master[RESOLUTIONS_TEXT_KEY];
  const written = word ? resolutionsToText(list) : "";
  return { ...made, list, leftOut: clauses.map(({ heading }) => heading || "Without a heading"), master: written === "" ? master : { ...master, [RESOLUTIONS_TEXT_KEY]: written } };
}
