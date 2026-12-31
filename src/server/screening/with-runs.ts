import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { CheckWithRun } from "./check-state";

// These checks with the state of the run each belongs to, for checkState.
export async function withRuns<T extends { runId: string }>(ctx: Ctx, checks: readonly T[]): Promise<(T & Pick<CheckWithRun, "run">)[]> {
  const runs = await getScopedDb(ctx).screeningRun.findMany({ where: { id: { in: [...new Set(checks.map(({ runId }) => runId))] } }, select: { id: true, status: true, errorCode: true } });
  const byId = new Map(runs.map((run) => [run.id, run]));
  return checks.map((check) => ({ ...check, run: byId.get(check.runId)! }));
}
