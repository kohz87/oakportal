import type { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { AcraLockLostError } from "./acra-lock-lost-error";
import { ACRA_COMMIT_TRANSACTION_TIMEOUT_MS, ACRA_MIN_KEPT_RATIO } from "./acra-sync-config";
import { ACRA_MESSAGES } from "./acra-sync-messages";
import { AcraShrunkError } from "./acra-shrunk-error";
import { AcraSyncError } from "./acra-sync-error";
import { findShrunkAcraDatasets } from "./find-shrunk-acra-datasets";
import { labelAcraDataset } from "./label-acra-dataset";
import { sumAcraCounts } from "./sum-acra-counts";
import type { AcraRefusedDrop } from "./read-acra-refused-drops";

// Makes the imported snapshot the current one, in one transaction: checks the run still owns the lock (the state row is locked until the
// commit, so no other run can take the lock in between), refuses a run that kept no rows, far fewer than before, or far fewer in any dataset
// than that dataset had before, deletes every row this run did not write (the rows of older snapshots and of earlier failed or refused
// attempts, whatever their date), and saves the state with the new counts. A refusal lists every drop it found, measured against the counts on file.
// keptByDataset is the rows this run wrote for each dataset. accepted is set for a run a person accepted as smaller ("Accept the smaller
// register"): the per-dataset counts and the drops of the refused run. Only a drop listed there is checked against the refused run's counts
// instead of the counts on file, so what the person saw is allowed but a further fall in it is not, and a dataset that was not listed
// is checked against the file as usual. The no-rows check always applies. Returns the new entity count.
export async function commitAcraSnapshot(
  ctx: Ctx,
  token: string,
  dataAsOf: string,
  keptByDataset: Record<string, number>,
  accepted: { counts: Record<string, unknown>; drops: AcraRefusedDrop[] } | null = null,
): Promise<number> {
  return getScopedDb(ctx).$transaction(
    async (tx) => {
      const owned = await tx.acraSyncState.updateMany({ where: { id: "main", lockRunId: token }, data: { lockHeartbeatAt: new Date() } });
      if (owned.count !== 1) throw new AcraLockLostError();
      const state = await tx.acraSyncState.findFirst({ where: { id: "main" }, select: { entityCount: true, datasetCounts: true } });
      const previousCounts = asJsonRecord(state?.datasetCounts);
      const previous = state?.entityCount ?? 0;
      const kept = sumAcraCounts(keptByDataset);
      if (kept === 0) throw new AcraSyncError(ACRA_MESSAGES.noneKept);
      // Every drop is measured against the counts on file (what the page and the audit entry show). A drop the person accepted is not a
      // reason to refuse unless it fell further than the refused run's counts; any other drop refuses the run.
      const acceptedLabels = new Set(accepted?.drops.map((drop) => drop.dataset));
      const stillShrunk = new Set(accepted ? findShrunkAcraDatasets(accepted.counts, keptByDataset).map((shrunk) => shrunk.datasetId) : []);
      const registerShrunk = (from: number) => from > 0 && kept < from * ACRA_MIN_KEPT_RATIO;
      const drops: AcraRefusedDrop[] = [];
      let refuse = false;
      if (registerShrunk(previous)) {
        drops.push({ dataset: null, previous, kept });
        refuse = !(accepted && acceptedLabels.has(null)) || registerShrunk(sumAcraCounts(accepted.counts));
      }
      for (const shrunk of findShrunkAcraDatasets(previousCounts, keptByDataset)) {
        const label = labelAcraDataset(shrunk.datasetId);
        drops.push({ dataset: label, previous: shrunk.previous, kept: shrunk.kept });
        if (!acceptedLabels.has(label) || stillShrunk.has(shrunk.datasetId)) refuse = true;
      }
      if (refuse) throw new AcraShrunkError(drops, keptByDataset);
      await tx.acraEntity.deleteMany({ where: { OR: [{ syncRunId: null }, { syncRunId: { not: token } }] } });
      const entityCount = await tx.acraEntity.count();
      await tx.acraSyncState.updateMany({
        where: { id: "main", lockRunId: token },
        data: {
          collectionLastUpdatedAt: dataAsOf,
          entityCount,
          datasetCounts: keptByDataset as Prisma.InputJsonObject,
          lastCompletedAt: new Date(),
          lastError: null,
        },
      });
      return entityCount;
    },
    { timeout: ACRA_COMMIT_TRANSACTION_TIMEOUT_MS },
  );
}
