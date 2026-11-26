import type { WriteResult } from "@/lib/proposals/write-result";
import type { FinancialActionResult } from "@/server/vault/financial/financial-types";

// What a person reads after saving or approving: done now, or sent to a person with approval (an agent's call).
export function financialWriteMessage(result: WriteResult<unknown>, doneText: string): FinancialActionResult {
  return { ok: true, message: result.kind === "done" ? doneText : "Sent for approval." };
}
