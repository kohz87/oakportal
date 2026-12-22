import { db } from "../../../src/lib/db/client";
import { FAKE_SCORE_URL } from "./fake-score-address";

const SCORE_KINDS = ["HAND_COMPANY", "INTAKE_ITEM", "PIPELINE_STEP", "VAULT_DOCUMENT"] as const;

// A workspace that could send a Score step in this pass must have every Score trigger such a step can use pointing at the made-up Score.
export async function assertNoRealScoreCall(): Promise<void> {
  // Only what this pass could run: automations that are on, and steps still in the queue.
  const automations = await db.automation.findMany({ where: { status: "ENABLED", deletedAt: null, steps: { some: { actionType: "HAND_TO_SCORE" } } }, select: { workspaceId: true } });
  const steps = await db.automationStepRun.findMany({ where: { actionType: "HAND_TO_SCORE", status: { in: ["PENDING", "PROCESSING", "FAILED_RETRYABLE"] } }, select: { workspaceId: true } });
  const workspaceIds = [...new Set([...automations, ...steps].map((row) => row.workspaceId))];
  const elsewhere = await db.scoreTrigger.count({ where: { workspaceId: { in: workspaceIds }, kind: { in: [...SCORE_KINDS] }, enabled: true, triggerUrl: { not: FAKE_SCORE_URL } } });
  if (elsewhere > 0) throw new Error("A Score step here could reach a real Score trigger. Switch those Score triggers off, or archive the automations with a Hand to Score step, then run again.");
}
