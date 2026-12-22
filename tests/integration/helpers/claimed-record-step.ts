import { randomUUID } from "node:crypto";
import type { AutomationActionType, AutomationTrigger, Prisma } from "@/generated/prisma/client";
import { makeAutomationCtx } from "@/lib/ctx/make-automation-ctx";
import { db } from "@/lib/db/client";
import type { AutomationActionInput } from "@/server/automations/actions/action-adapter";
import { recordStepPermissions } from "@/server/automations/actions/records/record-step-permissions";
import { effectKeyFor } from "@/server/automations/run/effect-key";
import { makeAutomation } from "./make-automation";

// A made-up automation run whose one record step holds a live claim, shaped as the runner leaves it. The adapter input is built the way
// runClaimedStep builds it: the ctx comes from makeAutomationCtx with the step's grants.
export async function claimedRecordStep(input: {
  workspaceId: string;
  ownerId: string;
  trigger: AutomationTrigger;
  formId?: string;
  subjectId: string;
  actionType: AutomationActionType;
  config: Record<string, unknown>;
}) {
  const automation = await makeAutomation({ workspaceId: input.workspaceId, ownerId: input.ownerId, trigger: input.trigger, formId: input.formId });
  const event = await db.automationEvent.create({
    data: {
      workspaceId: input.workspaceId,
      trigger: input.trigger,
      eventKey: randomUUID(),
      subjectId: input.subjectId,
      formId: input.formId ?? null,
      status: "DONE",
      actorType: "SYSTEM",
      actorName: "ZZ UX TEST",
    },
  });
  // The definition is what a matched run stores: its steps' settings, as JSON.
  const definition: Prisma.InputJsonObject = JSON.parse(
    JSON.stringify({ revision: 1, conditions: {}, steps: [{ position: 0, actionType: input.actionType, config: input.config }], skipReason: null }),
  );
  const run = await db.automationRun.create({
    data: {
      workspaceId: input.workspaceId,
      automationId: automation.id,
      eventId: event.id,
      automationRevision: 1,
      definition,
      facts: {},
      status: "RUNNING",
    },
  });
  const claimToken = randomUUID();
  const step = await db.automationStepRun.create({
    data: {
      workspaceId: input.workspaceId,
      runId: run.id,
      position: 0,
      actionType: input.actionType,
      effectKey: effectKeyFor(input.workspaceId, run.id, 0),
      status: "PROCESSING",
      attempts: 1,
      claimToken,
      leaseExpiresAt: new Date(Date.now() + 60_000),
    },
  });
  const grants = recordStepPermissions(input.actionType, input.config).map((permission) => permission.resource + ":" + permission.action);
  const ctx = makeAutomationCtx(input.workspaceId, { id: automation.id, name: automation.name, ownerUserId: input.ownerId }, run.id, grants);
  const adapterInput: AutomationActionInput = {
    ctx,
    runId: run.id,
    automationId: automation.id,
    ownerUserId: input.ownerId,
    position: 0,
    config: input.config,
    subject: { id: input.subjectId, trigger: input.trigger, formId: input.formId ?? null },
    effectKey: step.effectKey,
    claim: { stepRunId: step.id, claimToken },
  };
  return { adapterInput, automationName: automation.name, automationId: automation.id, runId: run.id, stepId: step.id, effectKey: step.effectKey };
}
