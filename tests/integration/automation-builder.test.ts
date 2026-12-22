import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { PermissionError, ConflictError } from "@/lib/errors";
import { archiveAutomation } from "@/server/automations/archive-automation";
import { createAutomation } from "@/server/automations/create-automation";
import { EnableRefusedError } from "@/server/automations/enable-refused-error";
import { enableAutomation } from "@/server/automations/enable-automation";
import { getAutomation } from "@/server/automations/get-automation";
import { listAutomations } from "@/server/automations/list-automations";
import { pauseAutomation } from "@/server/automations/pause-automation";
import { updateAutomation } from "@/server/automations/update-automation";
import { addMember } from "./helpers/add-member";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeBuilderFixture } from "./helpers/make-builder-fixture";

// The builder services: each one's happy path, a refused person, a refused state, and its audit entry. The AI is mocked and never called.
const ai = vi.hoisted(() => ({ complete: vi.fn() }));
vi.mock("@/lib/ai/complete", () => ({ complete: ai.complete }));

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const AI_STEP = { actionType: "AI_REVIEW" as const, config: {} };
const NAMED_CONDITION = { groups: [{ logic: "and", rules: [{ fieldKey: "answer.name", operator: "not_empty" }] }] };

async function makeDraft(fx: Awaited<ReturnType<typeof makeBuilderFixture>>, name: string) {
  const created = await createAutomation(fx.staff.ctx, { name, trigger: "FORM_SUBMITTED", formId: fx.formId });
  return created.id;
}

describe("create automation", () => {
  it("starts a draft for the form, with an audit entry", async () => {
    const fx = await makeBuilderFixture("au-b-create");
    workspaces.push(fx.workspaceId);
    const id = await makeDraft(fx, "ZZ UX TEST intake review");
    const row = await db.automation.findFirstOrThrow({ where: { id } });
    expect(row).toMatchObject({ status: "DRAFT", formId: fx.formId, createdById: fx.staff.userId, ownerUserId: null });
    const audit = await db.auditLog.findFirst({ where: { workspaceId: fx.workspaceId, action: "AUTOMATION_CREATED", resourceId: id } });
    expect(audit).not.toBeNull();
  });

  it("refuses a person without permission to build", async () => {
    const fx = await makeBuilderFixture("au-b-create-none", [["forms", "READ"], ["automations", "READ"]]);
    workspaces.push(fx.workspaceId);
    await expect(createAutomation(fx.staff.ctx, { name: "ZZ UX TEST no", trigger: "FORM_SUBMITTED", formId: fx.formId })).rejects.toThrow(PermissionError);
  });

  it("refuses an agent and a name already in use, and makes a new-company automation with no form", async () => {
    const fx = await makeBuilderFixture("au-b-create-refuse");
    workspaces.push(fx.workspaceId);
    await expect(createAutomation({ ...fx.staff.ctx, actor: "agent" }, { name: "ZZ UX TEST agent", trigger: "FORM_SUBMITTED", formId: fx.formId })).rejects.toThrow(
      "Automations can only be set up by a person.",
    );
    const made = await createAutomation(fx.staff.ctx, { name: "ZZ UX TEST new company", trigger: "COMPANY_CREATED", formId: fx.formId });
    expect((await db.automation.findFirstOrThrow({ where: { id: made.id } })).formId).toBeNull();
    await makeDraft(fx, "ZZ UX TEST taken");
    await expect(createAutomation(fx.staff.ctx, { name: "ZZ UX TEST taken", trigger: "FORM_SUBMITTED", formId: fx.formId })).rejects.toThrow(
      "An automation with this name already exists. Choose another name.",
    );
  });
});

describe("save automation", () => {
  it("saves the draft, its steps and its conditions, bumps the revision, and writes an audit entry", async () => {
    const fx = await makeBuilderFixture("au-b-save");
    workspaces.push(fx.workspaceId);
    const id = await makeDraft(fx, "ZZ UX TEST save");
    const saved = await updateAutomation(fx.staff.ctx, {
      automationId: id,
      name: "ZZ UX TEST save renamed",
      description: "Made-up description",
      trigger: "FORM_SUBMITTED",
      formId: fx.formId,
      conditions: NAMED_CONDITION,
      steps: [AI_STEP],
    });
    expect(saved.revision).toBe(2);
    const steps = await db.automationStep.findMany({ where: { automationId: id } });
    expect(steps).toHaveLength(1);
    expect(steps[0]).toMatchObject({ position: 0, actionType: "AI_REVIEW" });
    expect(steps[0]!.config).toEqual({ customContext: "", includeAttachmentNames: true });
    const row = await db.automation.findFirstOrThrow({ where: { id } });
    expect(row.conditions).toEqual(NAMED_CONDITION);
    expect(await db.auditLog.count({ where: { workspaceId: fx.workspaceId, action: "AUTOMATION_SAVED", resourceId: id } })).toBe(1);
  });

  it("refuses a change to an automation that is on, and refuses a person without update permission", async () => {
    const fx = await makeBuilderFixture("au-b-save-refuse");
    workspaces.push(fx.workspaceId);
    const id = await makeDraft(fx, "ZZ UX TEST on");
    await db.automation.update({ where: { id }, data: { status: "ENABLED" } });
    const draft = { name: "ZZ UX TEST on", trigger: "FORM_SUBMITTED" as const, formId: fx.formId, conditions: {}, steps: [AI_STEP] };
    await expect(updateAutomation(fx.staff.ctx, { automationId: id, ...draft })).rejects.toThrow(ConflictError);
    const reader = await makeBuilderFixture("au-b-save-reader", [["automations", "READ"], ["forms", "READ"]]);
    workspaces.push(reader.workspaceId);
    await expect(updateAutomation(reader.staff.ctx, { automationId: id, ...draft })).rejects.toThrow(PermissionError);
  });
});

describe("enable, pause and archive", () => {
  it("turns on for the person who turned it on, at the database clock, with an audit entry", async () => {
    const fx = await makeBuilderFixture("au-b-enable");
    workspaces.push(fx.workspaceId);
    const id = await makeDraft(fx, "ZZ UX TEST enable");
    await updateAutomation(fx.staff.ctx, { automationId: id, name: "ZZ UX TEST enable", trigger: "FORM_SUBMITTED", formId: fx.formId, conditions: {}, steps: [AI_STEP] });
    await enableAutomation(fx.staff.ctx, { automationId: id });
    const row = await db.automation.findFirstOrThrow({ where: { id } });
    expect(row).toMatchObject({ status: "ENABLED", ownerUserId: fx.staff.userId, enabledById: fx.staff.userId, pausedReason: null });
    expect(row.enabledAt).not.toBeNull();
    expect(Math.abs(row.enabledAt!.getTime() - Date.now())).toBeLessThan(60_000);
    expect(await db.auditLog.count({ where: { workspaceId: fx.workspaceId, action: "AUTOMATION_ENABLED", resourceId: id } })).toBe(1);
  });

  it("refuses a turn-on with the full list of problems, and changes nothing", async () => {
    const fx = await makeBuilderFixture("au-b-enable-refuse");
    workspaces.push(fx.workspaceId);
    const id = await makeDraft(fx, "ZZ UX TEST not ready");
    const error = await enableAutomation(fx.staff.ctx, { automationId: id }).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(EnableRefusedError);
    expect((error as EnableRefusedError).problems).toEqual(["Add at least one step."]);
    expect((await db.automation.findFirstOrThrow({ where: { id } })).status).toBe("DRAFT");
  });

  it("refuses a turn-on by a person without approve permission", async () => {
    const fx = await makeBuilderFixture("au-b-enable-perm", [["forms", "READ"], ["forms", "UPDATE"], ["automations", "READ"], ["automations", "UPDATE"]]);
    workspaces.push(fx.workspaceId);
    const id = await makeDraft(fx, "ZZ UX TEST perm");
    await expect(enableAutomation(fx.staff.ctx, { automationId: id })).rejects.toThrow(PermissionError);
  });

  it("pauses an automation that is on with a reason, and refuses to pause a draft", async () => {
    const fx = await makeBuilderFixture("au-b-pause");
    workspaces.push(fx.workspaceId);
    const id = await makeDraft(fx, "ZZ UX TEST pause");
    await expect(pauseAutomation(fx.staff.ctx, { automationId: id })).rejects.toThrow("Only an automation that is on can be paused.");
    await db.automation.update({ where: { id }, data: { status: "ENABLED" } });
    await pauseAutomation(fx.staff.ctx, { automationId: id });
    const paused = await db.automation.findFirstOrThrow({ where: { id } });
    expect(paused.status).toBe("PAUSED");
    expect(paused.pausedReason).toMatch(/^Paused by /);
    expect(await db.auditLog.count({ where: { workspaceId: fx.workspaceId, action: "AUTOMATION_PAUSED", resourceId: id } })).toBe(1);
  });

  it("archives an automation: it leaves the list and shows under archived, and a person without delete permission is refused", async () => {
    const fx = await makeBuilderFixture("au-b-archive");
    workspaces.push(fx.workspaceId);
    const id = await makeDraft(fx, "ZZ UX TEST archive");
    const noDelete = await addMember(fx.workspaceId, [["forms", "READ"], ["automations", "READ"], ["automations", "UPDATE"]]);
    await expect(archiveAutomation(noDelete.ctx, { automationId: id })).rejects.toThrow(PermissionError);
    await archiveAutomation(fx.staff.ctx, { automationId: id });
    const row = await db.automation.findFirstOrThrow({ where: { id } });
    expect(row).toMatchObject({ status: "ARCHIVED" });
    expect(row.deletedAt).not.toBeNull();
    expect((await listAutomations(fx.staff.ctx)).map((item) => item.id)).not.toContain(id);
    expect((await listAutomations(fx.staff.ctx, { filter: "archived" })).map((item) => item.id)).toContain(id);
    expect((await getAutomation(fx.staff.ctx, { automationId: id })).statusLabel).toBe("Archived");
    expect(await db.auditLog.count({ where: { workspaceId: fx.workspaceId, action: "AUTOMATION_ARCHIVED", resourceId: id } })).toBe(1);
  });
});
