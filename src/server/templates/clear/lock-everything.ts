import { Prisma } from "@/generated/prisma/client";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { lockTemplateUsers } from "../switch/lock-template-users";

// Holds still, until the transaction ends, all a move to the recycle bin reads and changes: automations with a document step and presets (lockTemplateUsers), then every template
// and every section, always in this order and by id. A document can still be made meanwhile: NO KEY UPDATE lets a row that points at a template through.
export async function lockEverything(tx: ScopedTx, workspaceId: string): Promise<void> {
  await lockTemplateUsers(tx, workspaceId, []);
  await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "DocumentTemplate" WHERE "workspaceId" = ${workspaceId} ORDER BY "id" FOR NO KEY UPDATE`);
  await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "TemplatePartial" WHERE "workspaceId" = ${workspaceId} ORDER BY "id" FOR NO KEY UPDATE`);
}
