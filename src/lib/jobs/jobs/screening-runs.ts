import { runScreeningQueue } from "@/server/screening/run/run-screening-queue";
import { jobResult } from "../job-result";

// Every minute: takes the Sentroweb checks that wait, for example after a restart, and ends those whose worker is gone. A check normally starts right after the press on Run check.
export async function screeningRunsJob(): Promise<string> {
  const { done, stopped, broken } = await runScreeningQueue();
  return jobResult(done + " Sentroweb checks done, " + stopped + " stopped early, " + broken + " workspaces failed", done + stopped, broken);
}
