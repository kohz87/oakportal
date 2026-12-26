import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import { getScopedDb } from "@/lib/db/scoped";
import { countNoun } from "@/lib/labels/count-noun";
import { hasPermission } from "@/lib/permissions/has-permission";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import { hasResolutionSlot } from "@/lib/templates/resolutions/has-resolution-slot";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { fieldsBySection } from "@/lib/templates/sections/fields-by-section";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { listTemplateUsers } from "./switch/list-template-users";

// The automations that are on and give a template the text of its resolutions, by name, when this text takes away the place it has for them: from its publish on they would stop
// (lost-resolutions-problem.ts). Somebody who may not see automations is told how many. The caller has checked that they may change the template.
export async function automationsLosingResolutions(ctx: Ctx, templateId: string, doc: TiptapNode): Promise<string[]> {
  const takes = (text: unknown) => hasResolutionSlot(text) || (isTiptapNode(text) && fieldsBySection(text).some(({ key }) => key === RESOLUTIONS_TEXT_KEY));
  if (takes(doc)) return [];
  const now = await getScopedDb(ctx).documentTemplate.findFirst({ where: { id: templateId, deletedAt: null }, select: { contentJson: true } });
  if (!now || !takes(now.contentJson)) return [];
  const { steps } = await listTemplateUsers(ctx, [templateId]);
  const gives = (config: unknown) => isRecord(config) && isRecord(config.values) && typeof config.values[RESOLUTIONS_TEXT_KEY] === "string" && config.values[RESOLUTIONS_TEXT_KEY].trim() !== "";
  const found = new Map(steps.flatMap(({ automation, config }) => (automation.on && gives(config) ? [[automation.id, "“" + automation.name + "”"] as const] : [])));
  if (found.size === 0) return [];
  return (await hasPermission(ctx, "automations", "read")) ? [...found.values()].sort((a, b) => a.localeCompare(b)) : [countNoun(found.size, "automation")];
}
