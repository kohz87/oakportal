import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { runHandToScoreStep } from "@/server/automations/actions/score/run-hand-to-score-step";
import { runStartTaskStep } from "@/server/automations/actions/tasks/run-start-task-step";
import { problemsForHandToScore } from "@/server/automations/problems-for-hand-to-score";
import { effectKeyFor } from "@/server/automations/run/effect-key";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { AUTOMATION_GRANTS, makeBuilderFixture } from "./helpers/make-builder-fixture";
import { makeFormProposal } from "./helpers/make-form-proposal";
import { setScoreTrigger } from "./helpers/set-score-trigger";

// Hand to Score for the intake item, the task from an earlier step and the finalised vault copy, each under the grants the runner gives that step.
// The Score HTTP call is mocked (sendTrigger). Score calls use node:http, so
// the sendTrigger mock is what keeps them off the network. Made-up data only.
const score = vi.hoisted(() => ({ bodies: [] as { kind: string; recordId: string; details: string[] }[] }));
vi.mock("@/lib/score/send-trigger", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/score/send-trigger")>()),
  sendTrigger: async (input: { body: string }) => {
    score.bodies.push(JSON.parse(input.body));
    return { ok: true, status: 202, bodyText: JSON.stringify({ ok: true, queued: true, queueId: "queue_zz" }) };
  },
}));

const workspaces: string[] = [];
beforeAll(() => {
  vi.stubGlobal("fetch", () => {
    throw new Error("ZZ UX TEST: no network in tests");
  });
});
afterAll(async () => {
  vi.unstubAllGlobals();
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string) {
  const fx = await makeBuilderFixture(label, [...AUTOMATION_GRANTS, ["tasks", "READ"], ["pipelines", "READ"]]);
  workspaces.push(fx.workspaceId);
  return fx;
}

describe("hand to Score: each kind of record", () => {
  it("hands the intake item of the response", async () => {
    const fx = await setup("score-intake");
    await setScoreTrigger(fx.workspaceId, "INTAKE_ITEM", true);
    const response = await fx.addResponse({ answers: {} });
    const item = await makeFormProposal(fx.workspaceId, response.id, { rows: [{ fieldKey: "company.name", label: "Company name", currentValue: null, incomingValue: "ZZ UX TEST Co" }] });
    const step = await claimedRecordStep({
      workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, subjectId: response.id,
      actionType: "HAND_TO_SCORE", config: { what: "intake_item", instruction: "ZZ UX TEST intake" },
    });
    score.bodies.length = 0;

    const out = await runHandToScoreStep(step.adapterInput);

    expect(score.bodies).toEqual([expect.objectContaining({ recordId: item.id })]);
    expect(await db.scoreJobLink.findFirstOrThrow({ where: { id: out.outputRef } })).toMatchObject({ resource: "intake", resourceId: item.id, status: "QUEUED", queueId: "queue_zz" });
  });

  it("hands the task an earlier step started", async () => {
    const fx = await setup("score-task");
    await setScoreTrigger(fx.workspaceId, "PIPELINE_STEP", true);
    const pipeline = await db.taskPipeline.create({ data: { workspaceId: fx.workspaceId, name: "ZZ UX TEST Score Pipeline" } });
    await db.taskPipelineVersion.create({ data: { workspaceId: fx.workspaceId, pipelineId: pipeline.id, version: 1, publishedAt: new Date() } });
    const response = await fx.addResponse({ answers: {}, companyId: fx.staff.company.id });
    const started = await claimedRecordStep({
      workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, subjectId: response.id,
      actionType: "START_TASK", config: { pipelineId: pipeline.id, titleTemplate: "ZZ UX TEST task", priority: "MEDIUM" },
    });
    const task = await runStartTaskStep(started.adapterInput);
    await db.automationStepRun.update({ where: { id: started.stepId }, data: { status: "SUCCEEDED", outputKind: task.outputKind, outputRef: task.outputRef } });
    // The Score step is the second step of the same run.
    const scoreStep = await claimedRecordStep({
      workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, subjectId: response.id,
      actionType: "HAND_TO_SCORE", config: { what: "task_from_step:1", instruction: "ZZ UX TEST task" },
    });
    await db.automationStepRun.update({ where: { id: scoreStep.stepId }, data: { runId: started.runId, position: 1, effectKey: effectKeyFor(fx.workspaceId, started.runId, 1) } });
    score.bodies.length = 0;

    const out = await runHandToScoreStep({ ...scoreStep.adapterInput, runId: started.runId, position: 1 });

    expect(score.bodies).toEqual([expect.objectContaining({ recordId: task.outputRef })]);
    expect(await db.scoreJobLink.findFirstOrThrow({ where: { id: out.outputRef } })).toMatchObject({ resource: "tasks", resourceId: task.outputRef });
  });

  it("hands the vault copy of a finalised document, without its file name", async () => {
    const fx = await setup("score-vault");
    await setScoreTrigger(fx.workspaceId, "VAULT_DOCUMENT", true);
    const file = await db.storedFile.create({
      data: { workspaceId: fx.workspaceId, storageKey: "test/zz-score-" + Date.now(), name: "zz.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: "0".repeat(64) },
    });
    const vault = await db.document.create({
      data: { workspaceId: fx.workspaceId, companyId: fx.staff.company.id, fileId: file.id, fileName: "ZZ UX TEST secret name.pdf", originalFileName: "zz.pdf", documentType: "Other", uploadedById: fx.staff.userId },
    });
    await db.processingDocument.create({ data: { workspaceId: fx.workspaceId, documentId: vault.id, pipelineStatus: "QUEUED" } });
    const document = await db.generatedDocument.create({
      data: { workspaceId: fx.workspaceId, title: "ZZ UX TEST final", content: "<p>ZZ</p>", status: "FINALIZED", companyId: fx.staff.company.id, metadata: { vaultDocumentId: vault.id }, createdById: fx.staff.userId },
    });
    const step = await claimedRecordStep({
      workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "DOCUMENT_FINALISED", subjectId: document.id,
      actionType: "HAND_TO_SCORE", config: { what: "finalised_vault_copy", instruction: "ZZ UX TEST vault" },
    });
    score.bodies.length = 0;

    const out = await runHandToScoreStep(step.adapterInput);

    expect(score.bodies).toEqual([expect.objectContaining({ recordId: vault.id })]);
    expect(JSON.stringify(score.bodies)).not.toContain("secret name");
    expect(await db.scoreJobLink.findFirstOrThrow({ where: { id: out.outputRef } })).toMatchObject({ resource: "vault", resourceId: vault.id });
  });
});

describe("a switched-off Score trigger", () => {
  // Every kind an automation can hand over, not set up and switched off: nothing is sent either way.
  it("is never called, and the step cannot be turned on", async () => {
    const fx = await setup("score-never");
    const cases = [
      { kind: "HAND_COMPANY", what: "company" },
      { kind: "INTAKE_ITEM", what: "intake_item" },
      { kind: "PIPELINE_STEP", what: "task_from_step:1" },
      { kind: "VAULT_DOCUMENT", what: "finalised_vault_copy" },
    ] as const;
    score.bodies.length = 0;
    for (const { kind, what } of cases) {
      const config = { what, instruction: "ZZ UX TEST never" };
      const step = await claimedRecordStep({
        workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "DOCUMENT_FINALISED", subjectId: "zz-never", actionType: "HAND_TO_SCORE", config,
      });
      for (const state of ["not set up", "switched off"]) {
        if (state === "switched off") await setScoreTrigger(fx.workspaceId, kind, false);
        await expect(runHandToScoreStep(step.adapterInput), kind + " " + state).rejects.toThrow("is not switched on for Score");
        const problems = await problemsForHandToScore(fx.staff.ctx, { trigger: "DOCUMENT_FINALISED", config, position: 0, steps: [{ actionType: "HAND_TO_SCORE", config }] });
        expect(problems.join(" "), kind + " " + state).toContain("is not switched on for Score");
      }
    }
    expect(score.bodies).toEqual([]);
  });
});
