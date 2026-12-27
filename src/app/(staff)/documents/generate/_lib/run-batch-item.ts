import { generateBatchItemAction } from "../actions/generate-batch-item-action";
import { ownValue } from "@/lib/own-value";
import { madeMessage } from "./made-message";
import { missingKeyLabel } from "./missing-key-label";
import type { RunRow } from "./wizard-types";

const LOST_CONTACT = "Oakportal could not be reached. Check your connection, then look in Generated documents before trying again.";
const CHANGED = "Its template was changed in Setup after this batch was started, and the text from before can't be printed. Your answers, the people you picked and what you wrote stay wherever the new text has a place for them.";

// Makes one draft of a started batch and says how it went. labelOf: the words this document asks a field with. shown: the document as its page showed it, when somebody opened it there.
export async function runBatchItem(input: { batchId: string; itemId: string; shown?: string }, labelOf: (key: string) => string): Promise<Pick<RunRow, "status" | "message" | "missing" | "templateNow">> {
  // A request that fails outright (the server is down, the connection drops) is shown as a message, never an endless "Generating…".
  const result = await generateBatchItemAction(input).catch(() => null);
  if (!result) return { status: "FAILED", message: LOST_CONTACT, missing: [] };
  if (!result.ok || result.status !== "GENERATED") {
    const { templateNow } = result;
    return { status: "FAILED", message: templateNow === undefined ? (result.ok ? result.message : result.error) : CHANGED, missing: [], ...(templateNow === undefined ? {} : { templateNow }) };
  }
  const missing = result.missing.map((key) => ({ key, label: ownValue(result.names ?? {}, key) ?? missingKeyLabel(key, labelOf) }));
  return { status: "GENERATED", message: madeMessage({ ...result, missing }), missing };
}
