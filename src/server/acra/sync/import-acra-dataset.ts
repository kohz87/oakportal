import type { Ctx } from "@/lib/ctx/types";
import { parseCsvStream } from "./parse-csv-stream";
import { requestAcraDownloadUrl } from "./request-acra-download-url";
import { openAcraDownloadStream } from "./open-acra-download-stream";
import { mapAcraCsvRow } from "./map-acra-csv-row";
import { writeAcraBatch } from "./write-acra-batch";
import { toStoredAcraRow, type AcraStoredRow } from "./to-stored-acra-row";
import { ACRA_BEAT_EVERY_ROWS, ACRA_DOWNLOAD_TIMEOUT_MS, ACRA_IMPORT_BATCH_SIZE } from "./acra-sync-config";
import { AcraSyncError } from "./acra-sync-error";
import { ACRA_MESSAGES } from "./acra-sync-messages";
import { tagAcraReadErrors } from "./tag-acra-read-errors";
import { toAcraSyncError } from "./to-acra-sync-error";

export interface ImportAcraDatasetOptions {
  datasetId: string;
  dataAsOf: string;
  keepUens: ReadonlySet<string>;
  apiKey: string | null;
  /** The run's lock id: every batch write checks it, so a run that was taken over writes nothing. */
  lockRunId: string;
  /** The run's heartbeat: called at the start and every few thousand rows read (a mostly filtered file writes few batches). */
  beat: () => Promise<void>;
}

// Streams one dataset CSV into the workspace's mirror, in batches. The timer starts before the download URL is requested and its
// abort reaches the CSV body; the polling calls have their own timeouts. Returns the number of rows written (after the filter and the removal of repeated UENs within a batch).
// A dropped connection is the download failure; only the parser's own errors are format errors.
// A file with no data rows is a failure (a broken download must not look like an empty dataset). Each stage fails with its own plain message.
export async function importAcraDataset(ctx: Ctx, options: ImportAcraDatasetOptions): Promise<number> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ACRA_DOWNLOAD_TIMEOUT_MS);
  try {
    await options.beat();
    const url = await requestAcraDownloadUrl(options.datasetId, options.apiKey).catch((err: unknown) => {
      throw toAcraSyncError(err, ACRA_MESSAGES.link);
    });
    const body = await openAcraDownloadStream(options.datasetId, url, controller.signal).catch((err: unknown) => {
      throw toAcraSyncError(err, ACRA_MESSAGES.download);
    });
    let batch: AcraStoredRow[] = [];
    let seen = 0;
    let written = 0;
    const records = parseCsvStream(tagAcraReadErrors(body));
    try {
      for (;;) {
        let next: IteratorResult<Record<string, string>>;
        let mapped: ReturnType<typeof mapAcraCsvRow> = null;
        try {
          next = await records.next();
          if (next.done) break;
          seen += 1;
          mapped = mapAcraCsvRow(next.value, options.keepUens);
        } catch (err) {
          throw toAcraSyncError(err, ACRA_MESSAGES.format);
        }
        if (seen % ACRA_BEAT_EVERY_ROWS === 0) await options.beat();
        if (!mapped) continue;
        batch.push(toStoredAcraRow(mapped, options.dataAsOf));
        if (batch.length >= ACRA_IMPORT_BATCH_SIZE) {
          written += await writeAcraBatch(ctx, options.lockRunId, batch);
          batch = [];
        }
      }
    } finally {
      // Stops the parser, which cancels the body, when the loop ended on an error.
      await records.return(undefined).catch(() => undefined);
    }

    if (seen === 0) throw new AcraSyncError(ACRA_MESSAGES.empty);
    written += await writeAcraBatch(ctx, options.lockRunId, batch);
    return written;
  } finally {
    // The parser cancels the body when it stops. The abort ends a download that is still running.
    clearTimeout(timer);
    controller.abort();
  }
}
