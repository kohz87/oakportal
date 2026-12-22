import { randomUUID } from "node:crypto";
import { db } from "@/lib/db/client";
import { makeAutomation } from "./make-automation";

// An AI review step already held by a worker, for a test that calls the action itself. Returns its claim.
export async function makeClaimedStep(input: { workspaceId: string; ownerId: string; formId: string; subjectId: string }) {
  const { workspaceId, formId, subjectId } = input;
  const automation = await makeAutomation({ workspaceId, ownerId: input.ownerId, trigger: "FORM_SUBMITTED", formId });
  const event = await db.automationEvent.create({
    data: { workspaceId, trigger: "FORM_SUBMITTED", eventKey: "form:" + subjectId, subjectId, formId, status: "DONE", actorType: "SYSTEM", actorName: "ZZ UX TEST" },
  });
  const run = await db.automationRun.create({ data: { workspaceId, automationId: automation.id, eventId: event.id, automationRevision: 1, definition: {}, facts: {} } });
  const claimToken = randomUUID();
  const step = await db.automationStepRun.create({
    data: { workspaceId, runId: run.id, position: 1, actionType: "AI_REVIEW", effectKey: "ZZ_" + run.id, status: "PROCESSING", claimToken },
  });
  return { stepRunId: step.id, claimToken };
}
