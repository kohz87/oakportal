import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { addPipelineStage } from "@/server/pipelines/add-pipeline-stage";
import { createPipeline } from "@/server/pipelines/create-pipeline";
import { publishPipelineVersion } from "@/server/pipelines/publish-pipeline-version";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { completeTask } from "@/server/tasks/complete-task";
import { autoCompleteStage } from "@/server/tasks/stages/auto-complete-stage";
import { createStageService } from "@/server/tasks/stages/create-stage-service";
import { decideStageApproval } from "@/server/tasks/stages/decide-stage-approval";
import { withStageClaim } from "@/server/tasks/stages/with-stage-claim";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeStageWorkspace } from "./helpers/make-stage-workspace";
import { STAGE_TEST_GRANTS } from "./helpers/stage-test-grants";
import { startStageTask } from "./helpers/make-stage-task";
import type { StageWorkspace } from "./helpers/stage-workspace-type";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

let env: StageWorkspace;
let approverCtx: Ctx;
let managerCtx: Ctx;
let plainCtx: Ctx;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  env = await makeStageWorkspace("stage-fixes");
  const approver = await makeUser({ name: "Mei Ling Tan" });
  const manager = await makeUser({ name: "Arjun Nair" });
  const plain = await makeUser({ name: "Siti Rahman" });
  await makeMembership(approver.id, env.ws.id, env.role.id);
  const managerRole = await makeRole(env.ws.id, [...STAGE_TEST_GRANTS, ["tasks", "APPROVE"]]);
  await makeMembership(manager.id, env.ws.id, managerRole.id);
  const plainRole = await makeRole(env.ws.id, STAGE_TEST_GRANTS);
  await makeMembership(plain.id, env.ws.id, plainRole.id);
  approverCtx = { ...personCtx(approver.id, env.ws.id, env.role.id), actorName: "Mei Ling Tan" };
  managerCtx = { ...personCtx(manager.id, env.ws.id, managerRole.id), actorName: "Arjun Nair" };
  plainCtx = { ...personCtx(plain.id, env.ws.id, plainRole.id), actorName: "Siti Rahman" };
});

afterAll(async () => {
  await deleteTestWorkspace(db, env.ws.id);
});

const stageRow = (stageId: string) => db.taskStage.findUniqueOrThrow({ where: { id: stageId } });
const activeServices = (variantId: string) => db.clientService.count({ where: { workspaceId: env.ws.id, serviceVariantId: variantId, status: { not: "ENDED" } } });

describe("S1: Create service under a double click", () => {
  it("creates one service when two tasks of the same company press the button together", async () => {
    const catalog = await makeServiceCatalog(env.ws.id);
    const config = { serviceVariantId: catalog.variant.id };
    const a = await startStageTask(env, { name: "Create services", actionType: "CREATE_SERVICE", actionConfig: config });
    const b = await startStageTask(env, { name: "Create services", actionType: "CREATE_SERVICE", actionConfig: config });
    const [first, second] = await Promise.all([createStageService(env.ctx, { stageId: a.stageId }), createStageService(env.ctx, { stageId: b.stageId })]);
    expect(first.serviceId).toBe(second.serviceId);
    expect([first.created, second.created].sort()).toEqual([false, true]);
    expect(await activeServices(catalog.variant.id)).toBe(1);
    expect((await stageRow(a.stageId)).status).toBe("COMPLETED");
    expect((await stageRow(b.stageId)).status).toBe("COMPLETED");
  });

  it("lets only one of two clicks on the same stage through, and creates one service", async () => {
    const catalog = await makeServiceCatalog(env.ws.id);
    const { stageId } = await startStageTask(env, { name: "Create services", actionType: "CREATE_SERVICE", actionConfig: { serviceVariantId: catalog.variant.id } });
    const results = await Promise.allSettled([createStageService(env.ctx, { stageId }), createStageService(env.ctx, { stageId })]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    const refused = results.find((result) => result.status === "rejected") as PromiseRejectedResult;
    expect(refused.reason).toBeInstanceOf(ConflictError);
    expect(await activeServices(catalog.variant.id)).toBe(1);
  });

  it("refuses two assignments of one variant to one company at the same moment", async () => {
    const catalog = await makeServiceCatalog(env.ws.id);
    const input = { companyId: env.company.id, serviceVariantId: catalog.variant.id, startDate: "2026-01-01", parameterValues: {} };
    const results = await Promise.allSettled([assignServiceVariant(env.ctx, input), assignServiceVariant(env.ctx, input), assignServiceVariant(env.ctx, input)]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(await activeServices(catalog.variant.id)).toBe(1);
  });

  it("needs services:read to link an existing service, and releases the claim when it refuses", async () => {
    const catalog = await makeServiceCatalog(env.ws.id);
    await assignServiceVariant(env.ctx, { companyId: env.company.id, serviceVariantId: catalog.variant.id, startDate: "2026-01-01", parameterValues: {} });
    const { stageId } = await startStageTask(env, { name: "Create services", actionType: "CREATE_SERVICE", actionConfig: { serviceVariantId: catalog.variant.id } });
    const limited = await makeRole(env.ws.id, [["tasks", "READ"], ["tasks", "UPDATE"], ["companies", "READ"]]);
    const user = await makeUser({ name: "Siti Rahman" });
    await makeMembership(user.id, env.ws.id, limited.id);
    await expect(createStageService(personCtx(user.id, env.ws.id, limited.id), { stageId })).rejects.toBeInstanceOf(PermissionError);
    expect((await stageRow(stageId)).linkedRecordId).toBeNull();
    // A person who may read services can link it.
    expect((await createStageService(env.ctx, { stageId })).created).toBe(false);
  });
});

describe("stage claims", () => {
  it("runs one of two simultaneous claims, and releases the claim when the run fails", async () => {
    const catalog = await makeServiceCatalog(env.ws.id);
    const { stageId } = await startStageTask(env, { name: "Create services", actionType: "CREATE_SERVICE", actionConfig: { serviceVariantId: catalog.variant.id } });
    let runs = 0;
    const slow = async () => {
      runs += 1;
      await new Promise((resolve) => setTimeout(resolve, 150));
      return "done";
    };
    const results = await Promise.allSettled([withStageClaim(env.ctx, stageId, slow), withStageClaim(env.ctx, stageId, slow)]);
    expect(runs).toBe(1);
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
    expect((await stageRow(stageId)).linkedRecordId).toMatch(/^pending:/);
    await db.taskStage.update({ where: { id: stageId }, data: { linkedRecordId: null } });
    await expect(withStageClaim(env.ctx, stageId, () => Promise.reject(new Error("boom")))).rejects.toThrow("boom");
    expect((await stageRow(stageId)).linkedRecordId).toBeNull();
  });

  it("takes over a claim left by a crashed request after five minutes", async () => {
    const catalog = await makeServiceCatalog(env.ws.id);
    const { stageId } = await startStageTask(env, { name: "Create services", actionType: "CREATE_SERVICE", actionConfig: { serviceVariantId: catalog.variant.id } });
    await db.taskStage.update({ where: { id: stageId }, data: { linkedRecordId: "pending:" + stageId } });
    await expect(withStageClaim(env.ctx, stageId, async () => "x")).rejects.toBeInstanceOf(ConflictError);
    await db.$executeRaw`UPDATE "TaskStage" SET "updatedAt" = now() - interval '10 minutes' WHERE id = ${stageId}`;
    await expect(withStageClaim(env.ctx, stageId, async () => "ok")).resolves.toBe("ok");
  });
});

describe("S2: Approval decisions", () => {
  it("never lets a reject re-open a stage a racing approve completed, and completes under the approver's own ctx", async () => {
    const { taskId, stageId, nextStageId } = await startStageTask(env, { name: "Risk review", actionType: "APPROVAL", actionConfig: { approverRoleId: env.role.id } });
    const [approve, reject] = await Promise.allSettled([
      decideStageApproval(approverCtx, { stageId, decision: "APPROVED" }),
      decideStageApproval(env.ctx, { stageId, decision: "REJECTED", note: "Late objection" }),
    ]);
    expect(approve.status).toBe("fulfilled");
    if (reject.status === "rejected") expect(reject.reason).toBeInstanceOf(ConflictError);
    const done = await stageRow(stageId);
    expect(done).toMatchObject({ status: "COMPLETED", decision: "APPROVED" });
    expect((await stageRow(nextStageId)).status).toBe("IN_PROGRESS");
    expect(await db.auditLog.count({ where: { workspaceId: env.ws.id, resourceId: taskId, action: "TASK_STAGE_COMPLETED" } })).toBe(1);
    // A reject that arrives after the approval is refused.
    await expect(decideStageApproval(env.ctx, { stageId, decision: "REJECTED" })).rejects.toBeInstanceOf(ConflictError);
    expect((await stageRow(stageId)).decision).toBe("APPROVED");
    const completion = await db.auditLog.findFirstOrThrow({ where: { workspaceId: env.ws.id, resourceId: taskId, action: "TASK_STAGE_COMPLETED" } });
    expect(completion.actorType).toBe("PERSON");
    expect(completion.actorId).toBe(approverCtx.userId);
  });

  it("records the approval and the completion in one transaction: a failing completion keeps the stage undecided", async () => {
    const { stageId } = await startStageTask(env, { name: "Risk review", actionType: "APPROVAL", actionConfig: { approverRoleId: env.role.id } });
    const task = await db.taskStage.findUniqueOrThrow({ where: { id: stageId } });
    await db.task.update({ where: { id: task.taskId }, data: { status: "PAUSED" } });
    await expect(decideStageApproval(approverCtx, { stageId, decision: "APPROVED" })).rejects.toBeInstanceOf(ValidationError);
    expect((await stageRow(stageId)).decision).toBeNull();
  });
});

describe("S3: Approval stages are always required", () => {
  it("refuses to publish an optional Approval stage", async () => {
    const pipeline = (await createPipeline(env.ctx, { name: "Optional approval" })) as { draftVersionId: string };
    await addPipelineStage(env.ctx, { versionId: pipeline.draftVersionId, stage: { name: "Sign-off", actionType: "APPROVAL", isRequired: false, actionConfig: { approverRoleId: env.role.id } } });
    await expect(publishPipelineVersion(env.ctx, { versionId: pipeline.draftVersionId })).rejects.toMatchObject({
      fieldErrors: { stages: [expect.stringContaining("always required")] },
    });
  });

  it("refuses Complete task while an approval is undecided, even on a stage stored as optional", async () => {
    const { taskId, stageId } = await startStageTask(env, { name: "Risk review", actionType: "APPROVAL", actionConfig: { approverRoleId: env.role.id } });
    await db.taskStage.update({ where: { id: stageId }, data: { isRequired: false } });
    await db.taskStage.updateMany({ where: { taskId, id: { not: stageId } }, data: { status: "COMPLETED", completedAt: new Date() } });
    await expect(completeTask(env.ctx, { taskId })).rejects.toBeInstanceOf(ValidationError);
    expect((await db.task.findUniqueOrThrow({ where: { id: taskId } })).status).not.toBe("COMPLETED");
  });
});

describe("S4: the approver can act, and managers can decide", () => {
  it("refuses to publish an approver (member or role) who cannot update tasks", async () => {
    const readOnly = await makeRole(env.ws.id, [["tasks", "READ"]]);
    const user = await makeUser({ name: "Siti Rahman" });
    await makeMembership(user.id, env.ws.id, readOnly.id);
    for (const config of [{ approverRoleId: readOnly.id }, { approverUserId: user.id }]) {
      const pipeline = (await createPipeline(env.ctx, { name: "Read-only approver " + Object.keys(config)[0] })) as { draftVersionId: string };
      await addPipelineStage(env.ctx, { versionId: pipeline.draftVersionId, stage: { name: "Sign-off", actionType: "APPROVAL", actionConfig: config } });
      await expect(publishPipelineVersion(env.ctx, { versionId: pipeline.draftVersionId })).rejects.toMatchObject({
        fieldErrors: { stages: [expect.stringContaining("cannot update tasks")] },
      });
    }
  });

  it("lets a tasks:approve holder decide as manager, audited, and nobody else", async () => {
    const { taskId, stageId } = await startStageTask(env, { name: "Risk review", actionType: "APPROVAL", actionConfig: { approverUserId: approverCtx.userId as string } });
    await expect(decideStageApproval(managerCtx, { stageId, decision: "APPROVED" })).rejects.toBeInstanceOf(PermissionError);
    await expect(decideStageApproval(plainCtx, { stageId, decision: "APPROVED", asManager: true })).rejects.toBeInstanceOf(PermissionError);
    expect((await stageRow(stageId)).decision).toBeNull();
    const result = await decideStageApproval(managerCtx, { stageId, decision: "APPROVED", asManager: true, note: "Approver is on leave." });
    expect(result.completed).toBe(true);
    expect((await stageRow(stageId)).decidedByName).toBe("Arjun Nair");
    const audit = await db.auditLog.findMany({ where: { workspaceId: env.ws.id, resourceId: taskId, action: "TASK_STAGE_DECIDED_AS_MANAGER" } });
    expect(audit).toHaveLength(1);
    expect(audit[0]?.summary).toContain("Decided as manager");
  });
});

describe("N6: publish checks match run time", () => {
  it("refuses a form that is not published and a service that is not active", async () => {
    const draftForm = await db.form.create({ data: { workspaceId: env.ws.id, title: "Draft KYC", slug: "draft-kyc-" + Math.random().toString(36).slice(2, 8), publicId: "dk-" + Math.random().toString(36).slice(2, 10), status: "DRAFT" } });
    const catalog = await makeServiceCatalog(env.ws.id);
    await db.serviceVariant.update({ where: { id: catalog.variant.id }, data: { isActive: false } });
    const pipeline = (await createPipeline(env.ctx, { name: "Loose checks" })) as { draftVersionId: string };
    await addPipelineStage(env.ctx, { versionId: pipeline.draftVersionId, stage: { name: "Send", actionType: "FORM_REQUEST", actionConfig: { formId: draftForm.id } } });
    await addPipelineStage(env.ctx, { versionId: pipeline.draftVersionId, stage: { name: "Create", actionType: "CREATE_SERVICE", actionConfig: { serviceVariantId: catalog.variant.id } } });
    await expect(publishPipelineVersion(env.ctx, { versionId: pipeline.draftVersionId })).rejects.toMatchObject({
      fieldErrors: { stages: [expect.stringContaining("not published"), expect.stringContaining("not active")] },
    });
  });
});

describe("auto-complete checks the stage type", () => {
  it("never completes a stage of a type the caller did not name", async () => {
    const { stageId } = await startStageTask(env, { name: "Draft", actionType: "AGENT_STEP" });
    expect(await autoCompleteStage(env.ws.id, stageId, "Form response", "FORM_REQUEST")).toBe(false);
    expect((await stageRow(stageId)).status).not.toBe("COMPLETED");
    expect(await autoCompleteStage(env.ws.id, stageId, "Wait until a date", "AGENT_STEP")).toBe(true);
  });

  it("puts a task back to waiting on the client when the completion fails after the resume", async () => {
    const { taskId, stageId } = await startStageTask(env, { name: "Risk review", actionType: "APPROVAL", actionConfig: { approverRoleId: env.role.id } });
    await db.task.update({ where: { id: taskId }, data: { status: "WAITING_ON_CLIENT" } });
    // An Approval stage cannot be completed by the system hook, so the resume must be undone.
    expect(await autoCompleteStage(env.ws.id, stageId, "Form response", "APPROVAL")).toBe(false);
    expect((await db.task.findUniqueOrThrow({ where: { id: taskId } })).status).toBe("WAITING_ON_CLIENT");
  });
});
