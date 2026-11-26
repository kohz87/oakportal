import type { WriteResult } from "@/lib/proposals/write-result";
import type { FinancialActionResult, FinancialView } from "@/server/vault/financial/financial-types";

// What a person reads after saving or approving: done now, or sent to a person with approval (an agent's call).
export function financialWriteMessage(result: WriteResult<FinancialView>, doneText: string): FinancialActionResult {
  if (result.kind === "done") return { ok: true, message: doneText, updatedAt: result.value.updatedAt };
  return { ok: true, message: "Sent for approval." };
}
