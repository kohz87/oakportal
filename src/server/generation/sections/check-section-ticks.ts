import type { Ctx } from "@/lib/ctx/types";
import { PermissionError, ValidationError } from "@/lib/errors";
import type { BatchSectionTicks } from "@/lib/templates/sections/batch-section-ticks-schema";
import type { BatchTemplate } from "./load-batch-templates";

// Refuses ticks nobody may give: any from an agent or an automation, one for a company or template outside the batch, and one for a
// section its template does not have or always prints.
export function checkSectionTicks(ctx: Ctx, input: { ticks: BatchSectionTicks; companyIds: readonly string[]; templates: readonly Pick<BatchTemplate, "id" | "sections">[] }): void {
  const { batch, companies } = input.ticks;
  const lists = [batch, ...Object.values(companies)];
  if (ctx.actor !== "person" && lists.some((list) => Object.values(list).some((ticks) => Object.keys(ticks).length > 0))) {
    throw new PermissionError("Only a person can choose the sections of a document.");
  }
  if (Object.keys(companies).some((id) => !input.companyIds.includes(id))) throw new ValidationError("Sections were chosen for a company that is not in this batch.");
  for (const [templateId, ticks] of lists.flatMap((list) => Object.entries(list))) {
    const template = input.templates.find((one) => one.id === templateId);
    if (!template) throw new ValidationError("Sections were chosen for a template that is not in this batch.");
    for (const id of Object.keys(ticks)) {
      const section = template.sections.find(({ attrs }) => attrs.id === id);
      if (!section) throw new ValidationError("A chosen section is not in its template any more. Reload the page and choose again.");
      if (section.attrs.use === "required") throw new ValidationError("A required section cannot be switched on or off.");
    }
  }
}
