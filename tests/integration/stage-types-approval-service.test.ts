import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { completeTaskStage } from "@/server/tasks/complete-task-stage";
import { createStageService } from "@/server/tasks/stages/create-stage-service";
import { decideStageApproval } from "@/server/tasks/stages/decide-stage-approval";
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
let otherCtx: Ctx;

beforeAll(async () => {
  env = await makeStageWorkspace("stage-approval");
  const approver = await makeUser({ name: "Mei Ling Tan" });
  const other = await makeUser({ name: "Arjun Nair" });
  await makeMembership(approver.id, env.ws.id, env.role.id);
  const otherRole = await makeRole(env.ws.id, STAGE_TEST_GRANTS);
  await makeMembership(other.id, env.ws.id, otherRole.id);
  approverCtx = { ...personCtx(approver.id, env.ws.id, env.role.id), actorName: "Mei Ling Tan" };
  otherCtx = personCtx(other.id, env.ws.id, otherRole.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, env.ws.id);
});

describe("Approval stage", () => {
  it("keeps the stage open on a rejection with the note, then completes on the approver's approval", async () => {
    const { taskId, stageId, nextStageId } = await startStageTask(env, {
      name: "Risk review",
      actionType: "APPROVAL",
      actionConfig: { approverUserId: approverCtx.userId as string },
    });
    await expect(decideStageApproval(otherCtx, { stageId, decision: "APPROVED" })).rejects.toBeInstanceOf(PermissionError);
    await expect(completeTaskStage(env.ctx, { stageId })).rejects.toBeInstanceOf(ValidationError);

    const rejected = await decideStageApproval(approverCtx, { stageId, decision: "REJECTED", note: "Source of funds is unclear." });
    expect(rejected.completed).toBe(false);
    const open = await db.taskStage.findUniqueOrThrow({ where: { id: stageId } });
    expect(open).toMatchObject({ status: "WAITING", decision: "REJECTED", decidedById: approverCtx.userId, decisionNote: "Source of funds is unclear." });
    expect(open.decidedAt).not.toBeNull();

    const approved = await decideStageApproval(approverCtx, { stageId, decision: "APPROVED", note: "Clarified by phone." });
    expect(approved.completed).toBe(true);
    const done = await db.taskStage.findUniqueOrThrow({ where: { id: stageId } });
    expect(done).toMatchObject({ status: "COMPLETED", decision: "APPROVED", decidedByName: "Mei Ling Tan" });
    expect((await db.taskStage.findUniqueOrThrow({ where: { id: nextStageId } })).status).toBe("IN_PROGRESS");
    const actions = (await db.auditLog.findMany({ where: { workspaceId: env.ws.id, resourceId: taskId } })).map((row) => row.action);
    expect(actions).toEqual(expect.arrayContaining(["TASK_STAGE_REJECTED", "TASK_STAGE_APPROVED", "TASK_STAGE_COMPLETED"]));
  });

  it("accepts anyone holding the named role, and refuses agents", async () => {
    const { stageId } = await startStageTask(env, { name: "Manager sign-off", actionType: "APPROVAL", actionConfig: { approverRoleId: otherCtx.roleId as string } });
    await expect(decideStageApproval({ ...approverCtx, actor: "agent", channel: "mcp" }, { stageId, decision: "APPROVED" })).rejects.toBeInstanceOf(PermissionError);
    await expect(decideStageApproval(approverCtx, { stageId, decision: "APPROVED" })).rejects.toBeInstanceOf(PermissionError);
    expect((await decideStageApproval(otherCtx, { stageId, decision: "APPROVED" })).completed).toBe(true);
  });

  it("needs tasks:approve when no approver is named", async () => {
    const { stageId } = await startStageTask(env, { name: "Sign-off", actionType: "APPROVAL", actionConfig: { approverRoleId: env.role.id } });
    await db.taskStage.update({ where: { id: stageId }, data: { actionConfig: { checklistItems: [], branches: [] } } });
    await expect(decideStageApproval(approverCtx, { stageId, decision: "APPROVED" })).rejects.toBeInstanceOf(PermissionError);
  });
});

describe("Create service stage", () => {
  it("creates the client service for the task's company and completes the stage", async () => {
    const catalog = await makeServiceCatalog(env.ws.id);
    const { stageId } = await startStageTask(env, { name: "Create services", actionType: "CREATE_SERVICE", actionConfig: { serviceVariantId: catalog.variant.id } });
    const result = await createStageService(env.ctx, { stageId });
    expect(result.created).toBe(true);
    const service = await db.clientService.findUniqueOrThrow({ where: { id: result.serviceId } });
    expect(service).toMatchObject({ companyId: env.company.id, serviceVariantId: catalog.variant.id });
    const stage = await db.taskStage.findUniqueOrThrow({ where: { id: stageId } });
    expect(stage).toMatchObject({ status: "COMPLETED", linkedRecordId: result.serviceId });
    expect(await db.auditLog.count({ where: { workspaceId: env.ws.id, action: "TASK_STAGE_SERVICE_CREATED" } })).toBe(1);
  });

  it("adopts a service the company already has, so a retry never hits the active-service conflict", async () => {
    const catalog = await makeServiceCatalog(env.ws.id);
    const first = await assignServiceVariant(env.ctx, { companyId: env.company.id, serviceVariantId: catalog.variant.id, startDate: "2026-01-01", parameterValues: {} });
    const existing = "service" in first ? first.service.id : "";
    const { stageId } = await startStageTask(env, { name: "Create services", actionType: "CREATE_SERVICE", actionConfig: { serviceVariantId: catalog.variant.id } });
    const result = await createStageService(env.ctx, { stageId });
    expect(result).toEqual({ serviceId: existing, created: false });
    await expect(createStageService(env.ctx, { stageId })).rejects.toBeInstanceOf(ConflictError);
  });

  it("needs a company on the task", async () => {
    const catalog = await makeServiceCatalog(env.ws.id);
    const { stageId } = await startStageTask(env, { name: "Create services", actionType: "CREATE_SERVICE", actionConfig: { serviceVariantId: catalog.variant.id } }, { companyId: null });
    await expect(createStageService(env.ctx, { stageId })).rejects.toBeInstanceOf(ValidationError);
  });

  it("is refused for an agent and without services:create", async () => {
    const catalog = await makeServiceCatalog(env.ws.id);
    const { stageId } = await startStageTask(env, { name: "Create services", actionType: "CREATE_SERVICE", actionConfig: { serviceVariantId: catalog.variant.id } });
    await expect(createStageService({ ...env.ctx, actor: "agent", channel: "mcp" }, { stageId })).rejects.toBeInstanceOf(PermissionError);
    const limited = await makeRole(env.ws.id, [["tasks", "READ"], ["tasks", "UPDATE"], ["catalog", "READ"], ["companies", "READ"]]);
    const user = await makeUser({ name: "Arjun Nair" });
    await makeMembership(user.id, env.ws.id, limited.id);
    await expect(createStageService(personCtx(user.id, env.ws.id, limited.id), { stageId })).rejects.toBeInstanceOf(PermissionError);
  });
});
