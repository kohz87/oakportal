import type { Ctx } from "@/lib/ctx/types";
import { HOME_ROW_LIMIT } from "./home-limits";
import type { SectionResult } from "./home-item";
import { loadCoverageItems } from "./load-coverage-items";
import { loadFailedBatchItems } from "./load-failed-batch-items";
import { loadFailedConnectorItems } from "./load-failed-connector-items";
import { loadFailedEnvelopeItems } from "./load-failed-envelope-items";
import { loadFailedExtractionItems } from "./load-failed-extraction-items";
import { softSection } from "./soft-section";

// Everything that needs a fix. The count adds every source; the rows are the first few across them.
export async function listNeedAFix(ctx: Ctx): Promise<SectionResult> {
  const parts = await Promise.all([
    softSection("coverage", () => loadCoverageItems(ctx, false)),
    softSection("failed-batches", () => loadFailedBatchItems(ctx)),
    softSection("failed-extractions", () => loadFailedExtractionItems(ctx)),
    softSection("failed-envelopes", () => loadFailedEnvelopeItems(ctx)),
    softSection("failed-connectors", () => loadFailedConnectorItems(ctx)),
  ]);
  return {
    count: parts.reduce((total, part) => total + part.count, 0),
    items: parts.flatMap((part) => part.items).slice(0, HOME_ROW_LIMIT),
  };
}
