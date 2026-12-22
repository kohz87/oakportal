import { randomUUID } from "node:crypto";
import type { AutomationActionType, AutomationStepStatus, AutomationRunStatus } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { makeAutomation } from "./make-automation";

// A made-up run of an ENABLED automation for one response, with its steps in the given states. The event is already DONE.
export async function makeRunWithSteps(input: {
  workspaceId: string;
  ownerId: string;
  formId: string;
  subjectId: string;
  runStatus: AutomationRunStatus;
  steps: { position: number; actionType: AutomationActionType; status: AutomationStepStatus; lastError?: string }[];
}) {
  const automation = await makeAutomation({ workspaceId: input.workspaceId, ownerId: input.ownerId, trigger: "FORM_SUBMITTED", formId: input.formId });
  const event = await db.automationEvent.create({
    data: { workspaceId: input.workspaceId, trigger: "FORM_SUBMITTED", eventKey: "form:" + input.subjectId + ":" + randomUUID(), subjectId: input.subjectId, formId: input.formId, status: "DONE", actorType: "SYSTEM", actorName: "ZZ UX TEST" },
  });
  const run = await db.automationRun.create({
    data: { workspaceId: input.workspaceId, automationId: automation.id, eventId: event.id, automationRevision: 1, definition: { revision: 1, conditions: {}, steps: input.steps.map((step) => ({ position: step.position, actionType: step.actionType, config: {} })), skipReason: null }, facts: {}, status: input.runStatus },
  });
  const stepIds: string[] = [];
  for (const step of input.steps) {
    const created = await db.automationStepRun.create({
      data: {
        workspaceId: input.workspaceId,
        runId: run.id,
        position: step.position,
        actionType: step.actionType,
        effectKey: randomUUID().replace(/-/g, ""),
        status: step.status,
        attempts: step.status === "NEEDS_ATTENTION" ? 5 : 0,
        availableAt: new Date(),
        lastError: step.lastError ?? null,
        lastErrorCode: step.lastError ? "AI_FAILED" : null,
      },
    });
    stepIds.push(created.id);
  }
  return { automationId: automation.id, runId: run.id, stepIds };
}
