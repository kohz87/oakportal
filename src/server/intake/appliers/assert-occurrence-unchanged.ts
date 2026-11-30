import type { Ctx } from "@/lib/ctx/types";
import { ConflictError } from "@/lib/errors";
import { describeOccurrenceForAgent } from "@/server/billing/describe-occurrence-for-agent";

// The row must still have the status and expected day the proposal was made against. If it moved, the approver is deciding
// about something else, so the item is refused and stays in the inbox.
export async function assertOccurrenceUnchanged(ctx: Ctx, occurrenceId: string, fromStatus: string, fromExpectedDay: string): Promise<void> {
  const now = await describeOccurrenceForAgent(ctx, occurrenceId);
  if (now.status !== fromStatus || now.expectedDay !== fromExpectedDay) {
    throw new ConflictError("This occurrence changed since the proposal. Propose it again.");
  }
}
