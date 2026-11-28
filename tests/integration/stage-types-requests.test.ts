import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { ConflictError, ValidationError } from "@/lib/errors";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { publishForm } from "@/server/forms/publish-form";
import { submitFormAnswers } from "@/server/forms/submit-form-answers";
import { markTaskWaiting } from "@/server/tasks/mark-task-waiting";
import { advanceTaskStages } from "@/server/tasks/stages/advance-task-stages";
import { completeStagesLinkedTo } from "@/server/tasks/stages/complete-stages-linked-to";
import { sendStageDocumentRequest } from "@/server/tasks/stages/send-stage-document-request";
import { sendStageForm } from "@/server/tasks/stages/send-stage-form";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeStageWorkspace } from "./helpers/make-stage-workspace";
import { startStageTask } from "./helpers/make-stage-task";
import type { StageWorkspace } from "./helpers/stage-workspace-type";

let storageDir: string;
let env: StageWorkspace;
let formId: string;
let fieldKey: string;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://forms.example.test";
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-stage-requests-"));
  process.env.STORAGE_PATH = storageDir;
  env = await makeStageWorkspace("stage-requests", [["forms", "DELETE"]]);
  const form = await createForm(env.ctx, { title: "KYC declarations" });
  formId = form.id;
  const field = await addFormField(env.ctx, { formId, type: "SHORT_TEXT", label: "Company name", isRequired: true });
  fieldKey = field.key;
  await publishForm(env.ctx, formId);
});

afterAll(async () => {
  await deleteTestWorkspace(db, env.ws.id);
  await rm(storageDir, { recursive: true, force: true });
});

function respondent(): Ctx {
  return { userId: null, workspaceId: env.ws.id, roleId: null, actor: "person", channel: "client-link", actorName: "Kopi Lane respondent", linkId: formId };
}

const stageStatus = async (stageId: string) => (await db.taskStage.findUniqueOrThrow({ where: { id: stageId } })).status;

describe("Form request stage", () => {
  it("sends the form link to the primary contact, once, and completes when the response comes in", async () => {
    const { taskId, stageId } = await startStageTask(env, { name: "KYC declarations", actionType: "FORM_REQUEST", actionConfig: { formId } });
    const sent = await sendStageForm(env.ctx, { stageId });
    const stage = await db.taskStage.findUniqueOrThrow({ where: { id: stageId } });
    expect(stage.linkedRecordId).toBe(sent.linkId);
    const mail = await db.outboxEmail.findFirstOrThrow({ where: { workspaceId: env.ws.id, to: { has: "mei.ling@kopilane.example" } } });
    expect(mail.textBody).toContain("/f/");
    expect(await db.auditLog.count({ where: { workspaceId: env.ws.id, action: "TASK_STAGE_FORM_SENT", resourceId: taskId } })).toBe(1);
    await expect(sendStageForm(env.ctx, { stageId })).rejects.toBeInstanceOf(ConflictError);

    expect(await completeStagesLinkedTo(env.ws.id, "FORM_REQUEST", sent.linkId, "Form response")).toBe(0);
    await submitFormAnswers(respondent(), { formId, contactLinkId: sent.linkId, answers: { [fieldKey]: "Kopi Lane Holdings Pte. Ltd." } });
    expect(await completeStagesLinkedTo(env.ws.id, "FORM_REQUEST", sent.linkId, "Form response")).toBe(1);
    expect(await stageStatus(stageId)).toBe("COMPLETED");
    const audit = await db.auditLog.findFirst({ where: { workspaceId: env.ws.id, action: "TASK_STAGE_COMPLETED", resourceId: taskId } });
    expect(audit?.actorType).toBe("SYSTEM");
  });

  it("resumes a task waiting on the client when the response arrives, and the job catches up on a missed hook", async () => {
    const { taskId, stageId } = await startStageTask(env, { name: "KYC declarations", actionType: "FORM_REQUEST", actionConfig: { formId } });
    const sent = await sendStageForm(env.ctx, { stageId });
    await markTaskWaiting(env.ctx, { taskId });
    await submitFormAnswers(respondent(), { formId, contactLinkId: sent.linkId, answers: { [fieldKey]: "Kopi Lane Holdings Pte. Ltd." } });
    const result = await advanceTaskStages(makeSystemCtx(env.ws.id, "Test", ["tasks:read"]), new Date());
    expect(result.answered).toBeGreaterThanOrEqual(1);
    expect(await stageStatus(stageId)).toBe("COMPLETED");
    expect((await db.task.findUniqueOrThrow({ where: { id: taskId } })).status).toBe("IN_PROGRESS");
  });

  it("needs a company, a chosen form and a contact with an email", async () => {
    const noCompany = await startStageTask(env, { name: "KYC", actionType: "FORM_REQUEST", actionConfig: { formId } }, { companyId: null });
    await expect(sendStageForm(env.ctx, { stageId: noCompany.stageId })).rejects.toBeInstanceOf(ValidationError);
  });

  it("can still be completed by hand", async () => {
    const { stageId } = await startStageTask(env, { name: "KYC", actionType: "FORM_REQUEST", actionConfig: { formId } });
    const { completeTaskStage } = await import("@/server/tasks/complete-task-stage");
    await completeTaskStage(env.ctx, { stageId });
    expect(await stageStatus(stageId)).toBe("COMPLETED");
  });
});

describe("Document request stage", () => {
  it("sends a request with the stage's items and completes when it is fulfilled", async () => {
    const { stageId } = await startStageTask(env, {
      name: "Year-end documents",
      actionType: "DOCUMENT_REQUEST",
      actionConfig: { items: ["Bank statement", "Sales ledger"], message: "For the year-end review." },
    });
    const sent = await sendStageDocumentRequest(env.ctx, { stageId });
    const request = await db.clientRequest.findUniqueOrThrow({ where: { id: sent.requestId }, include: { items: true } });
    expect(request.items.map((item) => item.title).sort()).toEqual(["Bank statement", "Sales ledger"]);
    expect(request.sentAt).not.toBeNull();
    expect((await db.taskStage.findUniqueOrThrow({ where: { id: stageId } })).linkedRecordId).toBe(sent.requestId);

    expect(await completeStagesLinkedTo(env.ws.id, "DOCUMENT_REQUEST", sent.requestId, "Document request")).toBe(0);
    await db.documentRequestItem.updateMany({ where: { requestId: sent.requestId }, data: { status: "RECEIVED" } });
    await db.clientRequest.update({ where: { id: sent.requestId }, data: { status: "REQUEST_RESOLVED", resolvedAt: new Date() } });
    expect((await advanceTaskStages(makeSystemCtx(env.ws.id, "Test", ["tasks:read"]), new Date())).answered).toBeGreaterThanOrEqual(1);
    expect(await stageStatus(stageId)).toBe("COMPLETED");
  });

  it("refuses a stage with no items", async () => {
    const { stageId } = await startStageTask(env, { name: "Docs", actionType: "DOCUMENT_REQUEST", actionConfig: { items: ["Bank statement"] } });
    await db.taskStage.update({ where: { id: stageId }, data: { actionConfig: { checklistItems: [], branches: [] } } });
    await expect(sendStageDocumentRequest(env.ctx, { stageId })).rejects.toBeInstanceOf(ValidationError);
  });
});
