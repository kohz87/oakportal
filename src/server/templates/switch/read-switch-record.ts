import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { switchRecordSchema, type SwitchRecord } from "@/lib/templates/switch/switch-record-schema";

// What was noted the last time this template took its Word template's place; null when it never did.
export async function readSwitchRecord(ctx: Ctx, templateId: string): Promise<SwitchRecord | null> {
  const row = await getScopedDb(ctx).documentTemplateVersion.findFirst({ where: { templateId, reason: "switched_on" }, orderBy: { version: "desc" }, select: { details: true } });
  return switchRecordSchema.safeParse(row?.details).data ?? null;
}
