import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { loadFormDraft } from "@/server/forms/public/load-form-draft";
import { publishForm } from "@/server/forms/publish-form";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { submitPublicForm } from "@/server/forms/public/submit-public-form";
import { markItemReceived } from "@/server/requests/mark-item-received";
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
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-stage-hooks-"));
  process.env.STORAGE_PATH = storageDir;
  env = await makeStageWorkspace("stage-hooks", [["forms", "DELETE"]]);
  const form = await createForm(env.ctx, { title: "KYC declarations" });
  formId = form.id;
  fieldKey = (await addFormField(env.ctx, { formId, type: "SHORT_TEXT", label: "Company name", isRequired: true })).key;
  await publishForm(env.ctx, formId);
});

afterAll(async () => {
  await deleteTestWorkspace(db, env.ws.id);
  await rm(storageDir, { recursive: true, force: true });
});

const respondent = (): Ctx => ({ userId: null, workspaceId: env.ws.id, roleId: null, actor: "person", channel: "client-link", actorName: "Kopi Lane respondent", linkId: formId });
const stageStatus = async (stageId: string) => (await db.taskStage.findUniqueOrThrow({ where: { id: stageId } })).status;

describe("live hooks", () => {
  it("completes a Form request stage when a resumed draft that carries the link is submitted", async () => {
    const { stageId } = await startStageTask(env, { name: "KYC declarations", actionType: "FORM_REQUEST", actionConfig: { formId } });
    const sent = await sendStageForm(env.ctx, { stageId });
    const saved = await saveFormDraft(respondent(), { formId, contactLinkId: sent.linkId, answers: { [fieldKey]: "Kopi Lane Holdings Pte. Ltd." } });
    expect(await loadFormDraft(respondent(), saved.draftId, formId)).not.toBeNull();
    await submitPublicForm(respondent(), { formId, answers: { [fieldKey]: "Kopi Lane Holdings Pte. Ltd." }, uploads: [], draftId: saved.draftId, contactLinkId: null });
    expect(await stageStatus(stageId)).toBe("COMPLETED");
  });

  it("completes a Document request stage when staff mark the last item received", async () => {
    const { stageId } = await startStageTask(env, { name: "Year-end documents", actionType: "DOCUMENT_REQUEST", actionConfig: { items: ["Bank statement", "Sales ledger"] } });
    const sent = await sendStageDocumentRequest(env.ctx, { stageId });
    const items = await db.documentRequestItem.findMany({ where: { requestId: sent.requestId }, orderBy: { title: "asc" } });
    await markItemReceived(env.ctx, items[0]!.id);
    expect(await stageStatus(stageId)).not.toBe("COMPLETED");
    await markItemReceived(env.ctx, items[1]!.id);
    expect(await stageStatus(stageId)).toBe("COMPLETED");
  });

  it("sends the form only once when two people press Send together", async () => {
    const { stageId } = await startStageTask(env, { name: "KYC declarations", actionType: "FORM_REQUEST", actionConfig: { formId } });
    const mailsBefore = await db.outboxEmail.count({ where: { workspaceId: env.ws.id } });
    const results = await Promise.allSettled([sendStageForm(env.ctx, { stageId }), sendStageForm(env.ctx, { stageId })]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(await db.outboxEmail.count({ where: { workspaceId: env.ws.id } })).toBe(mailsBefore + 1);
    expect(await db.contactFormLink.count({ where: { workspaceId: env.ws.id, formId } })).toBeGreaterThanOrEqual(1);
  });
});
