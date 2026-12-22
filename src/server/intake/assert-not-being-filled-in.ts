import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError } from "@/lib/errors";
import { isAutoClaimLive } from "./is-auto-claim-live";
import { readAutoApplyMarks } from "./read-auto-apply-marks";

// Refuses a person's action while an automation step is writing fields of the item (see isAutoClaimLive). A claim left by a step that
// stopped is settled before the action starts (settleStaleAutoClaim). Call this inside the caller's transaction, after the item's row
// is locked.
export async function assertNotBeingFilledIn(tx: ScopedTx, changes: unknown): Promise<void> {
  const claim = readAutoApplyMarks(changes).claim;
  if (claim && (await isAutoClaimLive(tx, claim))) {
    throw new ConflictError("An automation is filling in this item right now. Try again in a few minutes.");
  }
}
