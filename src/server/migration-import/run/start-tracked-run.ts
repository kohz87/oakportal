import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { db } from "@/lib/db/client";
import { writeAudit } from "@/lib/audit/write-audit";
import { logger } from "@/lib/log/logger";
import { acquireInstallImportLock } from "../lock/acquire-install-import-lock";
import { markStaleImportsFailed } from "../lock/mark-stale-imports-failed";
import { claimImportRun } from "../record/claim-import-run";
import type { OakcloudImportRow, OakcloudImportStatus } from "../record/import-record-types";
import { runTrackedImport } from "./run-tracked-import";

export type RunStart = { kind: "started"; finished: Promise<void> } | { kind: "busy" };

export type StartRunInput = {
  ctx: Ctx;
  record: OakcloudImportRow;
  password: string;
  dryRun: boolean;
  from: readonly OakcloudImportStatus[];
  startAction: string;
  startSummary: string;
};

// Takes the install lock (busy when another run holds it), claims the row and audits the start, then runs in the
// background. Resolves as soon as the run has started; finished settles when the outcome is recorded.
export async function startTrackedRun(input: StartRunInput): Promise<RunStart> {
  const { ctx, record, password, dryRun } = input;
  const lock = await acquireInstallImportLock();
  if (!lock) return { kind: "busy" };
  try {
    await markStaleImportsFailed();
    const claimed = await db.$transaction(async (tx) => {
      const ok = await claimImportRun(tx, { id: record.id, from: input.from, to: dryRun ? "PREVIEWING" : "IMPORTING", importedById: ctx.userId });
      if (ok) {
        await writeAudit(tx, ctx, {
          action: input.startAction,
          resource: "backup",
          resourceId: record.id,
          summary: input.startSummary,
        });
      }
      return ok;
    });
    if (!claimed) throw new ConflictError("This import changed. Reload the page and try again.");
  } catch (err) {
    await lock.release();
    throw err;
  }
  const finished = runTrackedImport({ record, ctx, password, dryRun, lock }).catch(() => {
    logger.error("Oakcloud import run did not record its outcome");
  });
  return { kind: "started", finished };
}
