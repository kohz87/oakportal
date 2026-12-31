import type { ScopedTx } from "@/lib/db/scoped-types";
import { RunTakenError } from "./run-taken-error";

export interface HeldRun {
  id: string;
  claimToken: string;
}

// The first step of every write for a run: it locks the run for this transaction and fails when it is no longer ours, so that a worker that was given up never writes a result.
export async function holdRun(tx: ScopedTx, { id, claimToken }: HeldRun, credits = 0): Promise<void> {
  const { count } = await tx.screeningRun.updateMany({ where: { id, claimToken, status: "RUNNING" }, data: { creditsUsed: { increment: credits } } });
  if (count === 0) throw new RunTakenError();
}
