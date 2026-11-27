import type { VaultDb } from "../vault-db";
import { loadFinancialExtraction } from "./load-financial-extraction";
import { maskFinancialView } from "./mask-financial-view";
import { toFinancialView } from "./to-financial-view";
import type { FinancialView } from "./financial-types";

// The reading as the screens show it (ID numbers masked), or null when there is none.
export async function loadFinancialView(db: VaultDb, documentId: string): Promise<FinancialView | null> {
  const row = await loadFinancialExtraction(db, documentId);
  return row ? maskFinancialView(toFinancialView(row)) : null;
}
