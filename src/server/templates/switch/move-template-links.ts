import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { toInputJson } from "@/lib/db/to-input-json";
import type { PresetUse, StepUse } from "./list-template-users";
import { withStepTemplate } from "./with-step-template";

// Points preset rows and automation steps at another template, in place, so each keeps its id and position. The revision of each
// automation goes up, as with any other change of its steps. Hold the locks of lockTemplateUsers.
export async function moveTemplateLinks(tx: ScopedTx, ctx: Ctx, links: { presets: readonly PresetUse[]; steps: readonly StepUse[] }, to: string): Promise<void> {
  await tx.documentTemplatePresetItem.updateMany({ where: { id: { in: links.presets.map((one) => one.id) } }, data: { templateId: to } });
  await tx.documentTemplatePreset.updateMany({ where: { id: { in: links.presets.map((one) => one.holderId) } }, data: { version: { increment: 1 }, updatedById: ctx.userId } });
  for (const step of links.steps) await tx.automationStep.update({ where: { id: step.id }, data: { config: toInputJson(withStepTemplate(step.config, to)) } });
  await tx.automation.updateMany({ where: { id: { in: links.steps.map((one) => one.automation.id) } }, data: { revision: { increment: 1 } } });
}
