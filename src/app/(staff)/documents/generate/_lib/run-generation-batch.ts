import { generateBatchItemAction } from "../actions/generate-batch-item-action";
import { startGenerationBatchAction, type StartBatchInput } from "../actions/start-generation-batch-action";
import { fieldLabel } from "./field-label";
import type { RunRow } from "./wizard-types";

export type BatchRunOutcome = { ok: true; batchId: string } | { ok: false; error: string };

// Starts the batch, then renders the drafts one at a time so each row shows its own progress.
export async function runGenerationBatch(
  input: StartBatchInput,
  onUpdate: (rows: RunRow[]) => void,
): Promise<BatchRunOutcome> {
  const started = await startGenerationBatchAction(input);
  if (!started.ok) return { ok: false, error: started.error };
  let rows: RunRow[] = started.items.map((item) => ({
    title: item.title,
    companyId: item.companyId,
    companyName: item.companyName,
    templateName: item.templateName,
    status: "NOT_STARTED",
    message: "",
    missing: [],
  }));
  onUpdate(rows);
  for (let index = 0; index < started.items.length; index += 1) {
    const item = started.items[index];
    if (!item) continue;
    rows = rows.map((row, position) => (position === index ? { ...row, status: "GENERATING" } : row));
    onUpdate(rows);
    const result = await generateBatchItemAction({ batchId: started.batchId, itemId: item.itemId });
    const next: Pick<RunRow, "status" | "message" | "missing"> = !result.ok
      ? { status: "FAILED", message: result.error, missing: [] }
      : result.status === "GENERATED"
        ? { status: "GENERATED", message: result.missing.length ? "Missing: " + result.missing.map(fieldLabel).join(", ") : "", missing: result.missing }
        : { status: "FAILED", message: result.message, missing: [] };
    rows = rows.map((row, position) => (position === index ? { ...row, ...next } : row));
    onUpdate(rows);
  }
  return { ok: true, batchId: started.batchId };
}

