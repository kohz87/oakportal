import { startGenerationBatchAction, type StartBatchInput } from "../actions/start-generation-batch-action";
import type { DocumentAt } from "./document-at";
import type { DraftClash } from "./draft-clash-result";
import { runBatchItem } from "./run-batch-item";
import type { RunRow } from "./wizard-types";

const LOST_CONTACT = "Oakportal could not be reached. Check your connection, then look in Generated documents before trying again.";

export type BatchRunOutcome = { ok: true; batchId: string } | { ok: false; error: string; clash?: DraftClash };

// What the page knows of its documents. shownOf: a document as its page showed it; undefined for one nobody opened, which is made from the same answers. labelOf: the
// words a document asks a field with.
export type BatchPage = { shownOf: (at: DocumentAt) => string | undefined; labelOf: (at: DocumentAt, key: string) => string };

// Starts the batch, then makes the drafts one at a time so each row shows its own progress.
export async function runGenerationBatch(input: StartBatchInput, { shownOf, labelOf }: BatchPage, onUpdate: (rows: RunRow[], batchId: string) => void): Promise<BatchRunOutcome> {
  const started = await startGenerationBatchAction(input).catch(() => null);
  if (!started) return { ok: false, error: LOST_CONTACT };
  if (!started.ok) return { ok: false, error: started.error, ...("clash" in started ? { clash: started.clash } : {}) };
  const { batchId } = started;
  let rows: RunRow[] = started.items.map((item) => ({ ...item, status: "NOT_STARTED", message: "", missing: [] }));
  onUpdate(rows, batchId);
  const put = (itemId: string, next: Partial<RunRow>) => {
    rows = rows.map((row) => (row.itemId === itemId ? { ...row, ...next } : row));
    onUpdate(rows, batchId);
  };
  for (const { itemId, companyId, templateId } of started.items) {
    put(itemId, { status: "GENERATING" });
    const shown = shownOf({ companyId, templateId });
    put(itemId, await runBatchItem({ batchId, itemId, ...(shown === undefined ? {} : { shown }) }, (key) => labelOf({ companyId, templateId }, key)));
  }
  return { ok: true, batchId };
}
