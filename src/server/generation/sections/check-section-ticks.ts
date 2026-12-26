import type { Ctx } from "@/lib/ctx/types";
import { PermissionError, ValidationError } from "@/lib/errors";
import { joinNames } from "@/lib/labels/join-names";
import type { BatchSectionTicks } from "@/lib/templates/sections/batch-section-ticks-schema";
import { isAddedSection } from "@/lib/templates/sections/is-added-section";
import { isResolutionSection } from "@/lib/templates/resolutions/is-resolution-section";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import type { TellProblem } from "../setup/tell-problem";
import { goneSectionNames } from "./gone-section-names";
import type { BatchTemplate } from "./load-batch-templates";

// Refuses ticks nobody may give: any from an agent or an automation, one for a company or template outside the batch, and one for a section that is always on (with tell its switch is dropped, and told). templates: with the resolutions of each
// document in them, so one may be here more than once. A section that is not in its template any more: switched on, it stops the batch by name, since its words would be missing (with tell it is told,
// with its id, so that the page can leave it out); switched off, it changes nothing, so the switch is dropped, and told once. A tick for a part of a resolution or for a section that was added here
// and taken out means nothing any more, and may come back with it.
export async function checkSectionTicks(ctx: Ctx, input: { ticks: BatchSectionTicks; companyIds: readonly string[]; templates: readonly Pick<BatchTemplate, "id" | "name" | "sections">[] }, tell?: TellProblem): Promise<void> {
  const { batch, companies } = input.ticks;
  const lists = [batch, ...Object.values(companies)];
  if (ctx.actor !== "person" && lists.some((list) => Object.values(list).some((ticks) => Object.keys(ticks).length > 0))) {
    throw new PermissionError("Only a person can choose the sections of a document.");
  }
  if (Object.keys(companies).some((id) => !input.companyIds.includes(id))) throw new ValidationError("Sections were chosen for a company that is not in this batch.");
  const gone = new Map<string, Map<string, boolean>>();
  for (const [templateId, ticks] of lists.flatMap((list) => Object.entries(list))) {
    const known = input.templates.filter((one) => one.id === templateId);
    if (known.length === 0) throw new ValidationError("Sections were chosen for a template that is not in this batch.");
    for (const [id, on] of Object.entries(ticks)) {
      const section = known.flatMap((one) => one.sections).find(({ attrs }) => attrs.id === id);
      if (section?.attrs.use === "required") {
        if (!tell) throw new ValidationError("A section that is always on cannot be switched. Reload the page and choose again.");
        // It may have been its choice until somebody changed the library or the template.
        if (!on) tell({ templateId, gone: true, dropped: [id], message: "“" + sectionLabel(section.attrs.title) + "” was switched off here, but it always prints now. It is on again." });
        else tell({ templateId, gone: true, dropped: [id], message: "“" + sectionLabel(section.attrs.title) + "” always prints now, so its switch here is gone." });
        continue;
      }
      if (section || isResolutionSection(id) || isAddedSection(id)) continue;
      const mine = gone.get(templateId) ?? new Map<string, boolean>();
      gone.set(templateId, mine.set(id, on || mine.get(id) === true));
    }
  }
  for (const [templateId, ids] of gone) {
    const { name } = input.templates.find((one) => one.id === templateId)!;
    const names = await goneSectionNames(ctx, templateId, [...ids.keys()]);
    const called = (id: string) => (names.has(id) ? "“" + names.get(id) + "”" : "A section");
    for (const [sectionId] of [...ids].filter(([, on]) => on)) {
      const message = called(sectionId) + " was switched on here, but " + name + " does not have it any more. Leave it out, or add a section with its words.";
      if (!tell) throw new ValidationError(message);
      tell({ templateId, sectionId, message });
    }
    const off = [...ids].flatMap(([id, on]) => (on ? [] : [id]));
    if (off.length === 0 || !tell) continue;
    const known = [...new Set(off.flatMap((id) => (names.has(id) ? [called(id)] : [])))];
    const what = known.length === 0 ? "What was switched off here is" : joinNames(known) + (known.length === 1 ? " was switched off here and is" : " were switched off here and are");
    tell({ templateId, gone: true, dropped: off, message: what + " not in " + name + " any more, so " + (off.length === 1 ? "that switch was" : "those switches were") + " dropped. Nothing else changed." });
  }
}
