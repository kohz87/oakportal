import { AcraSyncError } from "./acra-sync-error";
import { ACRA_MESSAGES } from "./acra-sync-messages";
import type { AcraRefusedDrop } from "./read-acra-refused-drops";

// A run refused because the download is much smaller than before. drops lists every drop found (the whole register and each dataset that
// fell), and keptByDataset is the rows the run kept per dataset. The sync saves both so the page can show the counts next to
// "Accept the smaller register", and the accepted run can be checked against them.
export class AcraShrunkError extends AcraSyncError {
  constructor(
    readonly drops: AcraRefusedDrop[],
    readonly keptByDataset: Record<string, number>,
  ) {
    super(ACRA_MESSAGES.shrunk);
    this.name = "AcraShrunkError";
  }
}
