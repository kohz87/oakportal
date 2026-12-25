import { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { toInputJsonObject } from "@/lib/db/to-input-json-object";
import { ConflictError, ValidationError } from "@/lib/errors";
import type { SwitchRecord } from "@/lib/templates/switch/switch-record-schema";
import type { TemplateSwitchKind } from "@/lib/templates/switch/template-switch-types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { writeTemplateVersion } from "../versions/write-template-version";
import { lockTemplateUsers } from "./lock-template-users";
import { moveTemplateLinks } from "./move-template-links";
import { planTemplateSwitch, type PlannedSwitch } from "./plan-template-switch";

const INPUT = z.object({ templateId: z.string().min(1).max(64), stamp: z.string().min(1).max(100) });
const AUDIT: Record<TemplateSwitchKind, { action: string; summary: string }> = {
  use: { action: "TEMPLATE_SWITCHED", summary: "Turned on in place of its Word template: " },
  replace: { action: "TEMPLATE_VERSION_REPLACED", summary: "Turned on in place of an older version from the same Word template: " },
  back: { action: "TEMPLATE_SWITCHED_BACK", summary: "Went back to the Word template " },
  on: { action: "TEMPLATE_TURNED_ON", summary: "Turned on template " },
  off: { action: "TEMPLATE_TURNED_OFF", summary: "Turned off template " },
};

// Turns a template on or off as the dialog showed it; an Oakportal version and its Word template, or two versions of one Word template, change places, with their presets and
// automation steps, all in one transaction. Refused when anything shown has changed since (stamp), or when something stops it. Documents
// already made or started keep their template. check runs under the locks, after the plan is made again and before anything changes: it throws when a caller has
// reasons of its own not to switch. approved: codes of what the person allowed all the same, kept with the switch. version is the new version of a template that took a Word template's place, else null.
export async function switchTemplate(ctx: Ctx, input: unknown, check?: (planned: PlannedSwitch) => Promise<void>, approved: readonly string[] = []): Promise<{ kind: TemplateSwitchKind; version: number | null }> {
  const { templateId, stamp } = parseOrThrow(INPUT, input);
  const same = (planned: PlannedSwitch) => {
    if (planned.plan.stamp !== stamp) throw new ConflictError("Something here changed while you were looking. Check it again.");
    return planned;
  };
  // The stamp covers the ids, so these are also the templates the plan under the locks is about.
  const first = same(await planTemplateSwitch(ctx, templateId));
  return getScopedDb(ctx).$transaction(
    async (tx) => {
      await lockTemplateUsers(tx, ctx.workspaceId, [first.on, first.off].flatMap((one) => one?.id ?? []));
      const planned = same(await planTemplateSwitch(ctx, templateId));
      const { plan, on, off, presets, steps, kept, wordTemplateId } = planned;
      if (plan.stops.length > 0) throw new ValidationError(plan.stops.join(" "));
      await check?.(planned);
      if (off?.isActive) await tx.documentTemplate.update({ where: { id: off.id }, data: { isActive: false } });
      let version: number | null = null;
      if (on && wordTemplateId !== null) {
        const after = await tx.documentTemplate.update({ where: { id: on.id }, data: { isActive: true, version: { increment: 1 } } });
        await writeTemplateVersion(tx, ctx, { before: on, after, reason: "switched_on", details: toInputJsonObject({ wordTemplateId, kept, ...(approved.length > 0 ? { approved: [...approved], wordVersion: off!.version } : {}) } satisfies SwitchRecord) });
        version = after.version;
      } else if (on) await tx.documentTemplate.update({ where: { id: on.id }, data: { isActive: true } });
      if (on) await moveTemplateLinks(tx, ctx, { presets, steps }, on.id);
      const { action, summary } = AUDIT[plan.kind];
      await writeAudit(tx, ctx, {
        action,
        resource: "templates",
        resourceId: (on ?? off)!.id,
        summary: summary + plan.name,
        before: { on: off?.isActive ? off.id : null },
        after: { on: on?.id ?? null, presetIds: [...new Set(presets.map((one) => one.holderId))], automationIds: [...new Set(steps.map((one) => one.automation.id))], ...(wordTemplateId !== null ? { wordTemplateId, ...(approved.length > 0 ? { approved: [...approved] } : {}) } : {}) },
      });
      return { kind: plan.kind, version };
    },
    { timeout: 30_000, maxWait: 10_000 },
  );
}
