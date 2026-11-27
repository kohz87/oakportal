import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit/write-audit";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import type { PurgeCounts } from "./purge-types";

// One audit row in another workspace (the purged one is about to be gone): ids and counts only, no values.
export async function purgeWriteAudit(
  tx: Prisma.TransactionClient,
  auditWorkspaceId: string,
  purged: { id: string; slug: string },
  counts: PurgeCounts,
  extra: { users: number; files: number },
): Promise<void> {
  const rows = counts.deleted.reduce((sum, d) => sum + d.count, 0);
  await writeAudit(tx, makeSystemCtx(auditWorkspaceId, "purge-workspace tool"), {
    action: "WORKSPACE_PURGED",
    resource: "workspace",
    resourceId: purged.id,
    summary: "Workspace " + purged.slug + " removed completely so its Oakcloud import can be redone (" + rows + " rows, " + extra.users + " users, " + extra.files + " files).",
    after: { slug: purged.slug, rows, users: extra.users, files: extra.files, tables: Object.fromEntries(counts.deleted.filter((d) => d.count > 0).map((d) => [d.table, d.count])) },
  });
}
