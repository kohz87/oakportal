import "./load-test-env";
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { renderBatchItem } from "@/server/generation/render-batch-item";
import { startBatchOnce } from "@/server/automations/actions/documents/start-batch-once";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import { resumeStepWithCompany } from "@/server/automations/resume-step-with-company";
import { getAutomationRun } from "@/server/automations/get-automation-run";
import { idForEffect } from "@/server/automations/run/id-for-effect";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { makeAutomation } from "./helpers/make-automation";
import { AUTOMATION_GRANTS, makeBuilderFixture } from "./helpers/make-builder-fixture";
import { makeRecordCompany } from "./helpers/make-record-company";

// The document and task steps through the runner, with the owner's real permissions: a draft and a task linked from the run, the company
// chosen by a person, the finalised-document trigger, and a render refused once the step is no longer held. PDF mocked; made-up data only.
const pdf = vi.hoisted(() => ({ htmlToPdf: vi.fn(async () => Buffer.from("%PDF-1.4 ZZ UX TEST")) }));
vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: pdf.htmlToPdf }));

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string) {
  const fx = await makeBuilderFixture(label, [
    ...AUTOMATION_GRANTS,
    ["companies", "READ"],
    ["generation", "CREATE"],
    ["generation", "UPDATE"],
    ["generation", "READ"],
    ["templates", "READ"],
    ["tasks", "CREATE"],
    ["tasks", "READ"],
  ]);
  workspaces.push(fx.workspaceId);
  const template = await db.documentTemplate.create({
    data: { workspaceId: fx.workspaceId, name: "ZZ UX TEST Runner Letter", content: "<p>Dear {{client_name}}</p>", placeholders: ["client_name"], createdById: fx.staff.userId, isActive: true },
  });
  const pipeline = await db.taskPipeline.create({ data: { workspaceId: fx.workspaceId, name: "ZZ UX TEST Runner Pipeline" } });
  await db.taskPipelineVersion.create({ data: { workspaceId: fx.workspaceId, pipelineId: pipeline.id, version: 1, publishedAt: new Date() } });
  return { ...fx, template, pipeline, system: makeSystemCtx(fx.workspaceId, "Automations", []) };
}

async function event(workspaceId: string, trigger: "FORM_SUBMITTED" | "DOCUMENT_FINALISED", subjectId: string, formId: string | null) {
  return db.automationEvent.create({ data: { workspaceId, trigger, eventKey: randomUUID(), subjectId, formId, actorType: "SYSTEM", actorName: "ZZ UX TEST" } });
}

const soon = () => new Date(Date.now() + 1000);

describe("document and task steps through the runner", () => {
  it("waits for a company, then makes one DRAFT and one task and links both from the run", async () => {
    const fx = await setup("run-docs");
    const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 0, actionType: "PREPARE_DOCUMENT", config: { templateIds: [fx.template.id], values: { client_name: "const:ZZ UX TEST" } } } });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 1, actionType: "START_TASK", config: { pipelineId: fx.pipeline.id, titleTemplate: "", priority: "MEDIUM" } } });
    const response = await fx.addResponse({ answers: {} });
    await event(fx.workspaceId, "FORM_SUBMITTED", response.id, fx.formId);

    await runWorkspaceAutomations(fx.system, soon());
    const run = await db.automationRun.findFirstOrThrow({ where: { automationId: automation.id } });
    const waiting = await db.automationStepRun.findFirstOrThrow({ where: { runId: run.id, position: 0 } });
    expect([waiting.status, waiting.needsInput]).toEqual(["NEEDS_ATTENTION", "company"]);
    // The task step waits its turn: nothing is made before a company is chosen.
    expect(await db.task.count({ where: { workspaceId: fx.workspaceId } })).toBe(0);

    const company = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Runner Co");
    await resumeStepWithCompany(fx.staff.ctx, { stepRunId: waiting.id, companyId: company.id });
    await runWorkspaceAutomations(fx.system, soon());

    const detail = await getAutomationRun(fx.staff.ctx, { runId: run.id });
    expect(detail.steps.map((step) => [step.status, step.outputKind, step.needsInput])).toEqual([
      ["SUCCEEDED", "generatedDocument", null],
      ["SUCCEEDED", "task", null],
    ]);
    expect([detail.canSeeDocuments, detail.canSeeTasks]).toEqual([true, true]);
    const draft = await db.generatedDocument.findFirstOrThrow({ where: { id: detail.steps[0]!.outputRef! } });
    expect([draft.status, draft.companyId, draft.createdById]).toEqual(["DRAFT", company.id, fx.staff.userId]);
    const task = await db.task.findFirstOrThrow({ where: { id: detail.steps[1]!.outputRef! } });
    // A task with no company is an internal one.
    expect(task.companyId).toBe(company.id);
    const made = await db.auditLog.findFirstOrThrow({ where: { workspaceId: fx.workspaceId, action: "TASK_CREATED" } });
    expect(made.after).toMatchObject({ automationRunId: run.id });
    expect(await db.esigningEnvelope.count({ where: { workspaceId: fx.workspaceId } })).toBe(0);
  });

  it("starts a task for a finalised document, and skips one that is gone", async () => {
    const fx = await setup("run-final");
    const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "DOCUMENT_FINALISED" });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 0, actionType: "START_TASK", config: { pipelineId: fx.pipeline.id, titleTemplate: "", priority: "MEDIUM" } } });
    const document = await db.generatedDocument.create({
      data: { workspaceId: fx.workspaceId, templateId: fx.template.id, templateVersion: 1, companyId: fx.staff.company.id, title: "ZZ UX TEST Final", content: "", status: "FINALIZED", createdById: fx.staff.userId },
    });
    await event(fx.workspaceId, "DOCUMENT_FINALISED", document.id, null);
    const gone = await event(fx.workspaceId, "DOCUMENT_FINALISED", "zz-gone", null);

    await runWorkspaceAutomations(fx.system, soon());

    const runs = await db.automationRun.findMany({ where: { automationId: automation.id } });
    expect(runs).toHaveLength(1);
    expect(runs[0]!.facts).toMatchObject({ "document.id": document.id, "document.companyId": fx.staff.company.id });
    expect((await db.task.findFirstOrThrow({ where: { workspaceId: fx.workspaceId } })).companyId).toBe(fx.staff.company.id);
    expect((await db.automationEvent.findFirstOrThrow({ where: { id: gone.id } })).status).toBe("SKIPPED");
  });

  it("draws nothing onto the document once the step is no longer held", async () => {
    const fx = await setup("run-fence");
    const response = await fx.addResponse({ answers: {} });
    const step = await claimedRecordStep({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, subjectId: response.id, actionType: "PREPARE_DOCUMENT", config: {} });
    const batchId = idForEffect(step.effectKey, "batch");
    await startBatchOnce(step.adapterInput.ctx, { batchId, claim: step.adapterInput.claim, templateIds: [fx.template.id], companyId: fx.staff.company.id, masterValues: { client_name: "ZZ UX TEST" } });
    const item = await db.documentGenerationBatchItem.findFirstOrThrow({ where: { batchId } });
    // Another worker takes the step over while this one is drawing.
    pdf.htmlToPdf.mockImplementationOnce(async () => {
      await db.automationStepRun.update({ where: { id: step.stepId }, data: { claimToken: "zz-other" } });
      return Buffer.from("%PDF-1.4 ZZ UX TEST");
    });

    await renderBatchItem(step.adapterInput.ctx, { batchId, itemId: item.id }, { claim: step.adapterInput.claim });

    const document = await db.generatedDocument.findFirstOrThrow({ where: { id: item.generatedDocumentId! } });
    expect([document.revision, document.pdfFileId]).toEqual([0, null]);
    // The item is left as the other worker finds it, not marked failed.
    expect((await db.documentGenerationBatchItem.findFirstOrThrow({ where: { id: item.id } })).status).toBe("GENERATING");
  });
});
