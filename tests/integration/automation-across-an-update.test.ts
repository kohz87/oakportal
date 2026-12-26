// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { startBatchOnce } from "@/server/automations/actions/documents/start-batch-once";
import { resumeStepWithCompany } from "@/server/automations/resume-step-with-company";
import { resumeStepWithTemplate } from "@/server/automations/resume-step-with-template";
import { retryStepRun } from "@/server/automations/retry-step-run";
import { idForEffect } from "@/server/automations/run/id-for-effect";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import { claimBatchItem } from "@/server/generation/claim-batch-item";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { AUTOMATION_GRANTS, makeBuilderFixture } from "./helpers/make-builder-fixture";

// An automation's document step that was under way when the program was replaced: it goes on from where it was, and makes its document once. The rows are as the Oakportal of 25 Dec 2026 leaves them.
// The PDF is mocked; everything here is made up.
vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: async () => new TextEncoder().encode("%PDF-1.4 ZZ UX TEST") }));

let fx: Awaited<ReturnType<typeof makeBuilderFixture>>;
let templateId: string;
const made: string[] = [];
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
beforeEach(async () => {
  fx = await makeBuilderFixture("auto-update", [...AUTOMATION_GRANTS, ["companies", "READ"], ["contacts", "READ"], ["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["vault", "CREATE"]]);
  made.push(fx.workspaceId);
  templateId = await template("Letter");
});
afterAll(async () => {
  for (const id of made) await deleteTestWorkspace(db, id);
});
const template = async (name: string) => (await db.documentTemplate.create({ data: { workspaceId: fx.workspaceId, name: "ZZ UX TEST " + name, content: "", placeholders: [], contentJson: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: name + " for {{client_name}}" }] }] }, createdById: fx.staff.userId, isActive: true } })).id;

type Step = Awaited<ReturnType<typeof claimedRecordStep>>;
async function begun(companyId: string | null = fx.staff.company.id): Promise<Step> {
  const response = await fx.addResponse({ answers: { name: "ZZ Client" }, companyId });
  return claimedRecordStep({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, subjectId: response.id, actionType: "PREPARE_DOCUMENT", config: { templateIds: [templateId], values: { client_name: "answer:name" } } });
}
const batchOf = (step: Step) => idForEffect(step.effectKey, "batch");
async function startBatch(step: Step) {
  await startBatchOnce(step.adapterInput.ctx, { batchId: batchOf(step), claim: step.adapterInput.claim, templateIds: [templateId], companyId: fx.staff.company.id, masterValues: { client_name: "ZZ Client" } });
  return db.documentGenerationBatchItem.findFirstOrThrow({ where: { batchId: batchOf(step) } });
}
// The program stopped: whatever it held runs out.
async function stopped(step: Step) {
  await db.automationStepRun.update({ where: { id: step.stepId }, data: { leaseExpiresAt: new Date(Date.now() - 1000) } });
  await db.documentGenerationBatchItem.updateMany({ where: { batchId: batchOf(step), generationClaimedAt: { not: null } }, data: { generationClaimedAt: new Date(Date.now() - 16 * 60_000) } });
}
const left = (step: Step, data: { lastError: string; needsInput: string | null }) => db.automationStepRun.update({ where: { id: step.stepId }, data: { status: "NEEDS_ATTENTION", claimToken: null, leaseExpiresAt: null, lastErrorCode: "VALIDATION", ...data } });
async function expectDone(step: Step, words: string) {
  const row = await db.automationStepRun.findUniqueOrThrow({ where: { id: step.stepId } });
  expect([row.status, row.lastError]).toEqual(["SUCCEEDED", null]);
  expect((await db.automationRun.findUniqueOrThrow({ where: { id: step.runId } })).status).toBe("SUCCEEDED");
  const documents = await db.generatedDocument.findMany({ where: { workspaceId: fx.workspaceId } });
  expect(documents).toHaveLength(1);
  expect([documents[0]!.id, documents[0]!.status]).toEqual([row.outputRef, "DRAFT"]);
  expect(documents[0]!.content).toContain(words);
}

describe("a document step that was under way at an update (integration)", () => {
  const places: Record<string, (step: Step) => Promise<unknown>> = {
    "claimed, with nothing made": async () => undefined,
    "its batch started and nothing printed": startBatch,
    "in the middle of printing": async (step) => claimBatchItem(step.adapterInput.ctx, batchOf(step), (await startBatch(step)).id),
    "printed and not marked as done": async (step) => generateBatchItem(step.adapterInput.ctx, { batchId: batchOf(step), itemId: (await startBatch(step)).id }, { claim: step.adapterInput.claim }),
  };
  it.each(Object.entries(places))("%s: is finished, with one document", async (_, go) => {
    const step = await begun();
    await go(step);
    await stopped(step);
    await runWorkspaceAutomations(fx.staff.ctx);
    await expectDone(step, "Letter for ");
  }, 60_000);

  it("waiting for a company: takes the one that is chosen", async () => {
    const step = await begun(null);
    await left(step, { lastError: "No company is known for this document. Choose one for this step, then the step runs again.", needsInput: "company" });
    await resumeStepWithCompany(fx.staff.ctx, { stepRunId: step.stepId, companyId: fx.staff.company.id });
    await runWorkspaceAutomations(fx.staff.ctx);
    await expectDone(step, "Letter for ");
  }, 60_000);

  it("stopped for its template before a template could be chosen: Retry offers the choice, and the choice is used", async () => {
    const step = await begun();
    await db.documentTemplate.update({ where: { id: templateId }, data: { deletedAt: new Date() } });
    await left(step, { lastError: "A template in this step is not available any more. Choose another in the step.", needsInput: null });
    await retryStepRun(fx.staff.ctx, { stepRunId: step.stepId });
    await runWorkspaceAutomations(fx.staff.ctx);
    expect(await db.automationStepRun.findUniqueOrThrow({ where: { id: step.stepId } })).toMatchObject({ status: "NEEDS_ATTENTION", needsInput: "template" });
    await resumeStepWithTemplate(fx.staff.ctx, { stepRunId: step.stepId, templateId: await template("Other") });
    await runWorkspaceAutomations(fx.staff.ctx);
    await expectDone(step, "Other for ");
  }, 60_000);
});
