import { NotFoundError } from "@/lib/errors";
import type { ScopedTx } from "@/lib/db/scoped-types";

// The occurrence in the workspace, or a not-found error. The scoped client already limits to the workspace.
export async function loadOccurrence(tx: ScopedTx, id: string) {
  const row = await tx.billingOccurrence.findFirst({ where: { id } });
  if (!row) throw new NotFoundError("Billing occurrence not found.");
  return row;
}
