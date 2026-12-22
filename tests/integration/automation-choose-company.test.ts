import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { resumeStepWithCompany } from "@/server/automations/resume-step-with-company";
import { checkStepDrafts } from "@/server/automations/check-step-drafts";
import { listCompanyOptions } from "@/server/companies/list-company-options";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { addMember } from "./helpers/add-member";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { AUTOMATION_GRANTS, makeBuilderFixture } from "./helpers/make-builder-fixture";
import { makeRecordCompany } from "./helpers/make-record-company";

// "Choose company": who is refused, in which state, and that any company can be found. Made-up data only.
vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: vi.fn(async () => Buffer.from("%PDF-1.4 ZZ UX TEST")) }));

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function waitingStep(label: string) {
  const fx = await makeBuilderFixture(label, [...AUTOMATION_GRANTS, ["companies", "READ"]]);
  workspaces.push(fx.workspaceId);
  const response = await fx.addResponse({ answers: {}, companyId: null });
  const step = await claimedRecordStep({
    workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, subjectId: response.id, actionType: "PREPARE_DOCUMENT", config: {},
  });
  await db.automationStepRun.update({ where: { id: step.stepId }, data: { status: "NEEDS_ATTENTION", needsInput: "company", claimToken: null, leaseExpiresAt: null } });
  const company = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Guard Co");
  return { fx, step, input: { stepRunId: step.stepId, companyId: company.id }, companyId: company.id };
}

describe("choose company refuses", () => {
  it("a member without automations approve or companies read, and an agent", async () => {
    const { fx, step, input } = await waitingStep("choose-who");
    const noApprove = await addMember(fx.workspaceId, [["automations", "READ"], ["companies", "READ"]]);
    const noCompanies = await addMember(fx.workspaceId, [["automations", "APPROVE"]]);
    // An agent acting for a member who holds both permissions.
    const agent = { ...fx.staff.ctx, actor: "agent" as const, channel: "mcp" as const };

    await expect(resumeStepWithCompany(noApprove.ctx, input)).rejects.toThrow(/permission/i);
    await expect(resumeStepWithCompany(noCompanies.ctx, input)).rejects.toThrow(/permission/i);
    await expect(resumeStepWithCompany(agent, input)).rejects.toThrow("only be chosen by a person");
    expect((await db.automationStepRun.findFirstOrThrow({ where: { id: step.stepId } })).status).toBe("NEEDS_ATTENTION");
  });

  it("an archived automation, a dismissed run, a step not waiting and a deleted company", async () => {
    const { fx, step, input, companyId } = await waitingStep("choose-state");
    const run = { where: { id: step.runId } };
    const automation = { where: { id: step.automationId } };
    const refuses = (words: string) => expect(resumeStepWithCompany(fx.staff.ctx, input)).rejects.toThrow(words);

    await db.automation.update({ ...automation, data: { status: "ARCHIVED" } });
    await refuses("archived");
    await db.automation.update({ ...automation, data: { status: "ENABLED" } });
    await db.automationRun.update({ ...run, data: { status: "DISMISSED" } });
    await refuses("dismissed");
    await db.automationRun.update({ ...run, data: { status: "NEEDS_ATTENTION" } });
    await db.automationStepRun.update({ where: { id: step.stepId }, data: { needsInput: null } });
    await refuses("not waiting for a company");
    await db.automationStepRun.update({ where: { id: step.stepId }, data: { needsInput: "company" } });
    await db.company.update({ where: { id: companyId }, data: { deletedAt: new Date() } });
    await refuses("not available");
  });

  it("to keep a chosen company in an automation's own settings", () => {
    const [saved] = checkStepDrafts("FORM_SUBMITTED", [{ actionType: "PREPARE_DOCUMENT", config: { templateIds: ["t"], values: {}, chosenCompanyId: "zz" } }]);
    expect(saved!.config).not.toHaveProperty("chosenCompanyId");
  });
});

describe("choose company in a large workspace", () => {
  it("finds the last of more than 300 companies by name, and takes it", async () => {
    const { fx, step } = await waitingStep("choose-many");
    await db.company.createMany({
      data: Array.from({ length: 301 }, (_, index) => ({ workspaceId: fx.workspaceId, name: "ZZ UX TEST Many " + String(index).padStart(3, "0"), uen: "ZZMANY" + index })),
    });

    const [found] = await listCompanyOptions(fx.staff.ctx, { search: "ZZ UX TEST Many 300" });

    expect(found?.label).toBe("ZZ UX TEST Many 300");
    await resumeStepWithCompany(fx.staff.ctx, { stepRunId: step.stepId, companyId: found!.value });
    expect((await db.automationStepRun.findFirstOrThrow({ where: { id: step.stepId } })).status).toBe("PENDING");
  });
});
