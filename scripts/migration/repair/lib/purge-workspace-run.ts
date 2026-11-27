import type { PrismaClient } from "@/generated/prisma/client";
import { acquireInstallImportLock } from "@/server/migration-import/lock/acquire-install-import-lock";
import { findPurgeFileKeys } from "./purge-find-file-keys";
import { findPurgeImportMarker } from "./purge-find-import-marker";
import { findPurgeUsers } from "./purge-find-users";
import { purgeCountSteps } from "./purge-count-steps";
import { planPurgeSteps } from "./purge-plan-steps";
import { purgePickAuditWorkspace } from "./purge-pick-audit-workspace";
import { purgeRemoveFiles } from "./purge-remove-files";
import { purgeRunSteps } from "./purge-run-steps";
import { purgeUserSteps } from "./purge-user-steps";
import { purgeWriteAudit } from "./purge-write-audit";
import { readPurgeFileKeys } from "./purge-read-file-keys";
import type { PurgeReport } from "./purge-types";

export interface PurgeInput {
  workspaceSlug: string;
  dryRun: boolean;
  // Tests only: skips the "came from an Oakcloud import" check.
  forceNotImported?: boolean;
  // Folder of command-line import reports (scripts/migration/reports).
  reportsDir: string;
  // Workspace that receives the audit entry. Default: where the import was started, else the oldest other active workspace.
  auditWorkspaceId?: string | null;
}

// How long the single transaction may run (one hour). A big workspace deletes in minutes; the default 5 seconds would cut it off.
const TRANSACTION_MS = 60 * 60 * 1000;

// Removes one imported workspace completely. Takes the install-wide import lock first (refuses while a preview or import
// holds it). Everything in the database goes in one transaction, so a failure leaves nothing half-deleted; the stored files
// go after the commit. If the process dies between the commit and the file removal, the bytes stay on disk: the next import
// finds a file that already exists under its key and reuses it, and the RUNBOOK says how to remove the folder by hand.
export async function purgeWorkspaceRun(db: PrismaClient, input: PurgeInput): Promise<PurgeReport> {
  const workspace = await db.workspace.findUnique({ where: { slug: input.workspaceSlug }, select: { id: true, slug: true } });
  if (workspace === null) throw new Error("No workspace has that slug.");
  const lock = await acquireInstallImportLock();
  if (lock === null) throw new Error("An Oakcloud import or preview is running. Wait for it to finish, then try again.");
  try {
    const marker = await findPurgeImportMarker(db, workspace.id, input.reportsDir);
    if (marker === null && input.forceNotImported !== true) {
      throw new Error("This workspace was not created by an Oakcloud import (no import record or report names it), so it is not removed.");
    }
    const plan = await planPurgeSteps(db);
    const users = await findPurgeUsers(db, workspace.id, plan.fks, plan.scoped);
    const steps = [...plan.steps, ...purgeUserSteps()];
    const userSummary = { deleted: users.deleteIds.length, keptWithOtherMembership: users.keptWithOtherMembership, keptStillReferenced: users.keptStillReferenced };
    const base = { workspaceSlug: workspace.slug, workspaceId: workspace.id, dryRun: input.dryRun, users: userSummary };
    const auditId = await purgePickAuditWorkspace(db, workspace.id, input.auditWorkspaceId ?? null, marker?.startedInWorkspaceId ?? null);
    if (input.dryRun) {
      const counts = await purgeCountSteps(db, steps, workspace.id, users.deleteIds);
      const files = await findPurgeFileKeys(workspace.id, await readPurgeFileKeys(db, workspace.id));
      return { ...base, counts, files: { removed: files.length }, audit: "dry-run" };
    }
    let keys: string[] = [];
    const counts = await db.$transaction(
      async (tx) => {
        keys = await findPurgeFileKeys(workspace.id, await readPurgeFileKeys(tx, workspace.id));
        const done = await purgeRunSteps(tx, steps, workspace.id, users.deleteIds);
        if (auditId !== null) await purgeWriteAudit(tx, auditId, workspace, done, { users: users.deleteIds.length, files: keys.length });
        return done;
      },
      { timeout: TRANSACTION_MS, maxWait: 10_000 },
    );
    const removed = await purgeRemoveFiles(workspace.id, keys);
    return { ...base, counts, files: { removed }, audit: auditId === null ? "none-no-other-workspace" : "written" };
  } finally {
    await lock.release();
  }
}
