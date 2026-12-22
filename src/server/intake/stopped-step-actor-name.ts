import type { ScopedTx } from "@/lib/db/scoped-types";

// The audit name for settling what a stopped step had claimed: its own automation, not whoever opened the item.
export async function stoppedStepActorName(tx: ScopedTx, stepRunId: string): Promise<string> {
  const step = await tx.automationStepRun.findFirst({ where: { id: stepRunId }, select: { runId: true } });
  const run = step ? await tx.automationRun.findFirst({ where: { id: step.runId }, select: { automationId: true } }) : null;
  const automation = run ? await tx.automation.findFirst({ where: { id: run.automationId }, select: { name: true } }) : null;
  return automation ? ('Automation "' + automation.name + '" (stopped part-way)').slice(0, 200) : "Automation (stopped part-way)";
}
