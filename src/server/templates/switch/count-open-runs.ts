import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { readRunDefinitionStep } from "@/server/automations/run/read-run-definition";
import { stepTemplateId } from "./step-template-id";

// How many automation runs under way still have a document to make from this template. A run keeps the steps it started with, so a
// switch does not reach it.
export async function countOpenRuns(ctx: Ctx, templateId: string): Promise<number> {
  const db = getScopedDb(ctx);
  const open = await db.automationStepRun.findMany({ where: { actionType: "PREPARE_DOCUMENT", status: { notIn: ["SUCCEEDED", "DISMISSED"] } }, select: { runId: true, position: true } });
  const runs = await db.automationRun.findMany({ where: { id: { in: open.map((step) => step.runId) }, status: { in: ["RUNNING", "NEEDS_ATTENTION"] } }, select: { id: true, definition: true } });
  return runs.filter((run) => open.some((step) => step.runId === run.id && stepTemplateId(readRunDefinitionStep(run.definition, step.position)?.config) === templateId)).length;
}
