import { Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { asJsonRecord } from "@/lib/forms/read-json/as-json-record";
import { logger } from "@/lib/log/logger";
import { AcraLockLostError } from "./acra-lock-lost-error";
import { AcraShrunkError } from "./acra-shrunk-error";
import { AcraSyncError } from "./acra-sync-error";
import { ACRA_DATASET_IDS } from "./acra-sync-config";
import { acraSyncErrorText } from "./acra-sync-error-text";
import { acraSyncFailureMessage } from "./acra-sync-failure-message";
import { ACRA_MESSAGES } from "./acra-sync-messages";
import { claimAcraSyncLock } from "./claim-acra-sync-lock";
import { commitAcraSnapshot } from "./commit-acra-snapshot";
import { fetchAcraCollectionUpdatedAt } from "./fetch-acra-collection-updated-at";
import { getAcraDatasetSpacingMs } from "./get-acra-dataset-spacing-ms";
import { importAcraDataset } from "./import-acra-dataset";
import { loadAcraApiKey } from "./load-acra-api-key";
import { loadAcraWorkspaceUens } from "./load-acra-workspace-uens";
import { makeAcraLockBeat } from "./make-acra-lock-beat";
import { readAcraRefusedDrops } from "./read-acra-refused-drops";
import { releaseAcraSyncLock } from "./release-acra-sync-lock";
import { sleepMs } from "./sleep-ms";
import { updateCompaniesBestEffort } from "./update-companies-best-effort";
import { writeAcraSyncState } from "./write-acra-sync-state";

export interface AcraSyncResult {
  synced: boolean;
  skipped: boolean;
  entityCount: number;
  dataAsOf: string | null;
  /** Companies whose compliance dates were moved forward from the synced records. */
  companiesUpdated: number;
  error?: string;
  reason?: "lock" | "up-to-date";
}

// Re-imports the ACRA mirror of one workspace when the collection changed (or always, with force). Runs one at a time: the run claims the
// lock with a token, keeps a heartbeat, and holds the lock through the company update; every write checks the token. A failure is saved as
// a fixed plain message in lastError (the detail goes to the log) rather than thrown. Rows are stamped with the new collection time, and the
// rows of older snapshots are deleted only after all 27 datasets imported and neither the rows kept in this run nor those of any one dataset
// fall far below the last counts. A run refused for that saves every drop it found and the counts it kept; "Accept the smaller register" lets
// the next run (and only that one) keep the smaller register, checked against those saved counts for the drops that were listed. The connector's API key, when there is one, speeds up the downloads.
// The company update also runs when the mirror is up to date, so a company that failed or was added since is caught up.
export async function syncAcraWorkspace(ctx: Ctx, options: { force?: boolean } = {}): Promise<AcraSyncResult> {
  await requirePermission(ctx, "acra", "update");
  const force = options.force === true;
  const token = await claimAcraSyncLock(ctx);
  if (!token) {
    logger.info("ACRA sync skipped: another run holds the lock", { workspaceId: ctx.workspaceId });
    return { synced: false, skipped: true, reason: "lock", entityCount: 0, dataAsOf: null, companiesUpdated: 0 };
  }
  const beat = makeAcraLockBeat(ctx, token);

  let apiKey: string | null = null;
  let started = false;
  let waiting = false;
  try {
    const state = await getScopedDb(ctx).acraSyncState.findFirst({ where: { id: "main" } });
    waiting = state?.refusedDrops != null || state?.smallerAccepted === true;
    apiKey = await loadAcraApiKey(ctx);
    const lastUpdatedAt = await fetchAcraCollectionUpdatedAt(apiKey);
    if (!lastUpdatedAt) throw new AcraSyncError(ACRA_MESSAGES.noDate);

    if (!force && state?.collectionLastUpdatedAt === lastUpdatedAt && state.entityCount > 0) {
      logger.info("ACRA sync skipped: local data is up to date", { workspaceId: ctx.workspaceId, dataAsOf: lastUpdatedAt });
      // A refusal still waiting for a person (and an acceptance not used yet) stays: this run imported nothing, so it neither decided nor used them.
      await writeAcraSyncState(ctx, token, { lastCompletedAt: new Date(), ...(state.refusedDrops == null ? { lastError: null } : {}) });
      const companiesUpdated = await updateCompaniesBestEffort(ctx, beat, apiKey);
      // A run that changed nothing keeps the last count, so the page does not read as if the data changed nothing.
      if (companiesUpdated) await writeAcraSyncState(ctx, token, { companiesUpdated });
      return { synced: false, skipped: true, reason: "up-to-date", entityCount: state.entityCount, dataAsOf: lastUpdatedAt, companiesUpdated: companiesUpdated ?? 0 };
    }

    // The acceptance of a smaller register is read and cleared as the import starts, so it applies to this run only. The run is then
    // checked against the counts of the refused run the person saw (not skipped), so a further drop is still refused.
    const accepted =
      state?.smallerAccepted === true && state.refusedCounts != null ? { counts: asJsonRecord(state.refusedCounts), drops: readAcraRefusedDrops(state.refusedDrops) } : null;
    await writeAcraSyncState(ctx, token, { smallerAccepted: false, refusedDrops: Prisma.DbNull, refusedCounts: Prisma.DbNull });
    started = true;

    const keepUens = await loadAcraWorkspaceUens(ctx);
    const keptByDataset: Record<string, number> = {};
    for (let index = 0; index < ACRA_DATASET_IDS.length; index += 1) {
      const datasetId = ACRA_DATASET_IDS[index]!;
      keptByDataset[datasetId] = await importAcraDataset(ctx, { datasetId, dataAsOf: lastUpdatedAt, keepUens, apiKey, lockRunId: token, beat });
      if (index < ACRA_DATASET_IDS.length - 1) await sleepMs(getAcraDatasetSpacingMs(apiKey !== null));
    }

    // Only now that every dataset imported (and the run still owns the lock): drop the rows of older snapshots and save the state.
    const entityCount = await commitAcraSnapshot(ctx, token, lastUpdatedAt, keptByDataset, accepted);
    const companiesUpdated = await updateCompaniesBestEffort(ctx, beat, apiKey);
    await writeAcraSyncState(ctx, token, { companiesUpdated });

    logger.info("ACRA sync completed", { workspaceId: ctx.workspaceId, entityCount, dataAsOf: lastUpdatedAt, companiesUpdated });
    return { synced: true, skipped: false, entityCount, dataAsOf: lastUpdatedAt, companiesUpdated: companiesUpdated ?? 0 };
  } catch (err) {
    const message = acraSyncFailureMessage(err);
    logger.error("ACRA sync failed", { workspaceId: ctx.workspaceId, error: message, detail: acraSyncErrorText(err, apiKey) });
    // A run that lost the lock saves nothing: the new owner's state is not its to write.
    // A failure before the import started (the date lookup) also saves nothing while a refusal or an acceptance is waiting: both stay, with the refusal's
    // message. Once the import started they were used or decided, so only a refusal of this run is saved with it.
    if (!(err instanceof AcraLockLostError) && (started || !waiting)) {
      const refused = err instanceof AcraShrunkError ? { refusedDrops: err.drops.map((drop) => ({ ...drop })), refusedCounts: { ...err.keptByDataset } } : { refusedDrops: Prisma.DbNull, refusedCounts: Prisma.DbNull };
      await writeAcraSyncState(ctx, token, { lastError: message, smallerAccepted: false, ...refused }).catch((saveErr) => {
        logger.error("ACRA sync could not save its failure", { workspaceId: ctx.workspaceId, detail: acraSyncErrorText(saveErr, apiKey) });
      });
    }
    return { synced: false, skipped: false, entityCount: 0, dataAsOf: null, companiesUpdated: 0, error: message };
  } finally {
    // Released only while the token still holds the lock; a run that was taken over frees nothing.
    await releaseAcraSyncLock(ctx, token).catch(() => undefined);
  }
}
