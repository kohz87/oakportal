import { generateBatchItemAction } from "../actions/generate-batch-item-action";
import { madeMessage } from "./made-message";
import { missingKeyLabel } from "./missing-key-label";
import type { RunRow } from "./wizard-types";

const LOST_CONTACT = "Oakportal could not be reached. Check your connection, then look in Generated documents before trying again.";

// Makes one draft of a started batch and says how it went. labelOf: the words this document asks a field with. shown: the document as its page showed it, when somebody opened it there.
export async function runBatchItem(input: { batchId: string; itemId: string; shown?: string }, labelOf: (key: string) => string): Promise<Pick<RunRow, "status" | "message" | "missing" | "revision">> {
  // A request that fails outright (the server is down, the connection drops) is shown as a message, never an endless "Generating…".
  const result = await generateBatchItemAction(input).catch(() => null);
  if (!result) return { status: "FAILED", message: LOST_CONTACT, missing: [], revision: null };
  if (!result.ok) return { status: "FAILED", message: result.error, missing: [], revision: null };
  if (result.status !== "GENERATED") return { status: "FAILED", message: result.message, missing: [], revision: null };
  const missing = result.missing.map((key) => ({ key, label: missingKeyLabel(key, labelOf) }));
  return { status: "GENERATED", message: madeMessage({ ...result, missing }), missing, revision: result.revision };
}
