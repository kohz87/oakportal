import type { Ctx } from "@/lib/ctx/types";
import { HOME_ROW_LIMIT } from "./home-limits";
import type { HomeItem, SectionResult } from "./home-item";
import type { HomeSources } from "./load-home-sources";
import { loadDuplicateChargeItems } from "./load-duplicate-charge-items";
import { pickNeedAFixRows } from "./pick-need-a-fix-rows";
import { loadFailedBatchItems } from "./load-failed-batch-items";
import { loadFailedConnectorItems } from "./load-failed-connector-items";
import { loadFailedEnvelopeItems } from "./load-failed-envelope-items";
import { loadFailedExtractionItems } from "./load-failed-extraction-items";
import { SHARED_SOURCES } from "./need-a-fix-shared-sources";
import { softSection } from "./soft-section";

// Everything that needs a fix: overdue deadlines, overdue or due-today tasks, billing gaps, duplicated billing charges and failed work, without
// the Start here item. The count adds every source; the rows are the first few across them, with the duplicated-charges row always among them.
export async function listNeedAFix(ctx: Ctx, sources: HomeSources, startHere: HomeItem | null,
  companyId?: string,
): Promise<SectionResult> {
  const failed = await Promise.all([
    softSection("failed-batches", () => loadFailedBatchItems(ctx, companyId)),
    softSection("failed-extractions", () => loadFailedExtractionItems(ctx, companyId)),
    softSection("failed-envelopes", () => loadFailedEnvelopeItems(ctx, companyId)),
    softSection("failed-connectors", () => loadFailedConnectorItems(ctx, companyId)),
    softSection("duplicate-charges", () => loadDuplicateChargeItems(ctx, companyId)),
  ]);
  // Duplicated charges sit with the billing (coverage) items, ahead of the failed-work rows.
  const [failedBatches, failedExtractions, failedEnvelopes, failedConnectors, duplicateCharges] = failed;
  const parts = [sources.deadlines, sources.tasks, sources.coverage, duplicateCharges, failedBatches, failedExtractions, failedEnvelopes, failedConnectors];
  const shownAtTop = startHere !== null && SHARED_SOURCES.includes(startHere.source);
  const total = parts.reduce((sum, part) => sum + part.count, 0);
  return {
    count: Math.max(total - (shownAtTop ? 1 : 0), 0),
    items: pickNeedAFixRows(
      parts
        .flatMap((part) => part.items)
        .filter((item) => item.id !== startHere?.id)
        .map((item) => ({ ...item, pill: null })),
      HOME_ROW_LIMIT,
    ),
  };
}
