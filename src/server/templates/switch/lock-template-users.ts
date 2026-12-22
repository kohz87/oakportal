import { Prisma } from "@/generated/prisma/client";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { lockTemplate } from "../lock-template";

// Holds still, until the transaction ends, everything a switch reads and changes: automations with a document step, presets, then the
// templates. Always in this order, and by id: a save of a preset holds the preset while it waits for a template.
export async function lockTemplateUsers(tx: ScopedTx, workspaceId: string, templateIds: readonly string[]): Promise<void> {
  await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "Automation" WHERE "workspaceId" = ${workspaceId} AND "id" IN (SELECT "automationId" FROM "AutomationStep" WHERE "workspaceId" = ${workspaceId} AND "actionType" = 'PREPARE_DOCUMENT') ORDER BY "id" FOR NO KEY UPDATE`);
  await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "DocumentTemplatePreset" WHERE "workspaceId" = ${workspaceId} ORDER BY "id" FOR NO KEY UPDATE`);
  for (const id of [...templateIds].sort()) await lockTemplate(tx, workspaceId, id);
}
