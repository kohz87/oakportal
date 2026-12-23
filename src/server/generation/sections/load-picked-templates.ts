import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { PartialMap } from "@/lib/templates/render-types";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { loadActiveTemplates } from "../load-active-templates";
import type { PlanTemplate } from "../plan-batch-items";
import { loadBatchTemplates, type BatchTemplate } from "./load-batch-templates";

// The active templates a person picked, with the text of the version their page was showing: someone may have saved the template since. A
// version that was not kept is refused, because the ticks and answers were given for text that is gone. plans carry the version used, versions the one each
// template has now.
export async function loadPickedTemplates(ctx: Ctx, templateIds: readonly string[], seen: Readonly<Record<string, number>>): Promise<{ plans: PlanTemplate[]; templates: BatchTemplate[]; partials: PartialMap; versions: Record<string, number> }> {
  const active = await loadActiveTemplates(ctx, templateIds);
  const { templates, partials } = await loadBatchTemplates(ctx, active.map(({ id, version }) => ({ id, version: seen[id] ?? version })));
  const plans = active.flatMap((plan) => {
    const used = templates.find((template) => template.id === plan.id);
    if (!used) return [];
    const wanted = seen[plan.id];
    if (wanted !== undefined && used.version !== wanted && !isOakDocTemplate(used.contentJson)) {
      throw new ValidationError("The template " + plan.name + " has changed since this page was opened. Reload the page and check your choices.");
    }
    return [{ ...plan, version: used.version }];
  });
  return { plans, templates, partials, versions: Object.fromEntries(active.map(({ id, version }) => [id, version])) };
}
