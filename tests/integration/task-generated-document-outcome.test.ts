// @vitest-environment node
import "./load-test-env";
import { beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { completeTaskStage } from "@/server/tasks/complete-task-stage";
import { makeStageWorkspace } from "./helpers/make-stage-workspace";
import { startStageTask } from "./helpers/make-stage-task";

const GENERATION = { name: "Generate Document", actionType: "DOCUMENT_GENERATION" };

async function documentFor(workspaceId: string, createdById: string, data: { companyId: string | null; title: string; deletedAt?: Date; status?: "DRAFT" | "FINALIZED" | "ARCHIVED" }) {
  return db.generatedDocument.create({ data: { workspaceId, createdById, content: "<p>x</p>", ...data } });
}

async function recordIdErrors(promise: Promise<unknown>): Promise<string[] | undefined> {
  const err: unknown = await promise.then(
    () => undefined,
    (thrown: unknown) => thrown,
  );
  expect(err).toBeInstanceOf(ValidationError);
  return (err as ValidationError).fieldErrors.recordId;
}

describe("a Generate Document stage's linked document", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("completes with one of the task company's live documents", async () => {
    const env = await makeStageWorkspace("task-doc-ok");
    const doc = await documentFor(env.ws.id, env.user.id, { companyId: env.company.id, title: "Engagement letter" });
    const { stageId } = await startStageTask(env, GENERATION);
    await completeTaskStage(env.ctx, { stageId, outcome: { type: "GENERATED_DOCUMENT", generatedDocumentId: doc.id } });
    const stage = await db.taskStage.findUniqueOrThrow({ where: { id: stageId } });
    expect(stage.status).toBe("COMPLETED");
  });

  it("refuses a document that does not exist, was removed or is archived, with a message under the record field", async () => {
    const env = await makeStageWorkspace("task-doc-missing");
    const { stageId } = await startStageTask(env, GENERATION);
    const removed = await documentFor(env.ws.id, env.user.id, { companyId: env.company.id, title: "Removed", deletedAt: new Date() });
    const archived = await documentFor(env.ws.id, env.user.id, { companyId: env.company.id, title: "Archived", status: "ARCHIVED" });
    for (const id of ["no-such-document", removed.id, archived.id]) {
      const errors = await recordIdErrors(completeTaskStage(env.ctx, { stageId, outcome: { type: "GENERATED_DOCUMENT", generatedDocumentId: id } }));
      expect(errors).toEqual(["No live generated document has that ID."]);
    }
    expect((await db.taskStage.findUniqueOrThrow({ where: { id: stageId } })).status).not.toBe("COMPLETED");
  });

  it("refuses another company's document", async () => {
    const env = await makeStageWorkspace("task-doc-other");
    const other = await db.company.create({ data: { workspaceId: env.ws.id, uen: "201998765M", name: "Harbourline Logistics Pte. Ltd." } });
    const foreign = await documentFor(env.ws.id, env.user.id, { companyId: other.id, title: "Harbourline letter" });
    const { stageId } = await startStageTask(env, GENERATION);
    const errors = await recordIdErrors(completeTaskStage(env.ctx, { stageId, outcome: { type: "GENERATED_DOCUMENT", generatedDocumentId: foreign.id } }));
    expect(errors).toEqual(["Choose one of this company's generated documents."]);
  });

  it("lets an internal task link any live document of the workspace", async () => {
    const env = await makeStageWorkspace("task-doc-internal");
    const doc = await documentFor(env.ws.id, env.user.id, { companyId: env.company.id, title: "Engagement letter" });
    const { stageId } = await startStageTask(env, GENERATION, { companyId: null });
    await completeTaskStage(env.ctx, { stageId, outcome: { type: "GENERATED_DOCUMENT", generatedDocumentId: doc.id } });
    expect((await db.taskStage.findUniqueOrThrow({ where: { id: stageId } })).status).toBe("COMPLETED");
  });
});
