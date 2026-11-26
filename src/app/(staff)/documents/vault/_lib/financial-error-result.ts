import type { FinancialActionResult } from "@/server/vault/financial/financial-types";
import { toVaultActionState } from "./to-vault-action-state";

// A thrown error as the short message the financial screens show. A field's own message is added when there is one.
export function financialErrorResult(err: unknown): FinancialActionResult {
  const state = toVaultActionState(err);
  const detail = Object.values(state.fieldErrors).flat()[0];
  return { ok: false, message: detail && !state.error.includes(detail) ? state.error + " " + detail : state.error };
}
