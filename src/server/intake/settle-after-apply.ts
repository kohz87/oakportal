import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/log/logger";
import type { ProposalForApply } from "./appliers/intake-applier";
import { settleProposal } from "./settle-proposal";

const ATTEMPTS = 3;

// Phase 3: records the result after the appliers have committed. A failure here must never put the item back to PENDING (that
// would let the appliers run twice), so it is retried and, if it still fails, the item stays claimed and the person is told.
export async function settleAfterApply(
  ctx: Ctx,
  proposal: ProposalForApply & { sourceName: string },
  run: { outcome: "APPLIED" | "PARTIAL"; acceptedCount: number; appliedKeys: string[]; failures: string[] },
): Promise<void> {
  let last: unknown;
  for (let attempt = 1; attempt <= ATTEMPTS; attempt += 1) {
    try {
      await getScopedDb(ctx).$transaction((tx) => settleProposal(tx, ctx, proposal, run));
      return;
    } catch (err) {
      last = err;
      logger.error("settling an applied intake item failed", { proposalId: proposal.id, attempt });
    }
  }
  logger.error("intake item applied but not settled", { proposalId: proposal.id, error: String(last) });
  throw new AppError(
    "The changes were applied but this item could not be marked done. Do not apply it again; ask an administrator to check it.",
    "SETTLE_FAILED",
    500,
  );
}
