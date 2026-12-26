import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, PermissionError } from "@/lib/errors";
import { flagStepNeedsInput } from "@/server/automations/actions/documents/flag-step-needs-input";
import { runPrepareDocumentStep } from "@/server/automations/actions/documents/run-prepare-document-step";
import { enableAutomation } from "@/server/automations/enable-automation";
import { listRunTemplateChoices } from "@/server/automations/list-run-template-choices";
import { resumeStepWithTemplate } from "@/server/automations/resume-step-with-template";
import { createServiceVariant } from "@/server/catalog/create-service-variant";
import { getWizardDraft } from "@/server/generation/drafts/get-wizard-draft";
import { saveWizardDraft } from "@/server/generation/drafts/save-wizard-draft";
import { generateAgentDocument } from "@/server/generation/generate-agent-document";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { applyRecordDelete } from "@/server/intake/appliers/apply-record-delete";
import { listTemplatesTool } from "@/server/mcp/tools/list-templates";
import { restoreTemplate } from "@/server/recycle-bin/restore-template";
import { moveToBin } from "@/server/templates/clear/move-to-bin";
import { readBinMove } from "@/server/templates/clear/read-bin-move";
import { undoBinGroup } from "@/server/templates/clear/undo-bin-group";
import { savePreset } from "@/server/templates/save-preset";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeClearFixture } from "./helpers/make-clear-fixture";
import { waitForLock } from "./helpers/wait-for-lock";

vi.mock("@/lib/pdf/html-to-signable-pdf", () => ({ htmlToSignablePdf: async () => ({ bytes: Buffer.from("%PDF-1.4 ZZ UX TEST"), anchors: [] }) }));

let t: Awaited<ReturnType<typeof makeClearFixture>>;
beforeAll(async () => {
  t = await makeClearFixture("cleared-pointers");
});
afterAll(async () => {
  await deleteTestWorkspace(db, t.ws.id);
});
const agent = (): Ctx => ({ ...t.owner, actor: "agent", channel: "mcp", actorName: "ZZ Score" });
const documentStep = (automationId: string, templateId: string) => db.automationStep.create({ data: { workspaceId: t.ws.id, automationId, position: 0, actionType: "PREPARE_DOCUMENT", config: { templateIds: [templateId], values: {} } } });

describe("moving templates and sections to the recycle bin (integration)", () => {
  it("takes one or several together, says beforehand what stops it and what points at them, and moves none when one is refused", async () => {
    const preset = await savePreset(t.owner, { name: "ZZ UX TEST pack", templateIds: [t.letter.id, t.plain.id] });
    expect(await readBinMove(t.owner, { templateIds: [t.plain.id, t.used.id] })).toEqual({ stops: [], notes: ["ZZ UX TEST Used by an agreement: used by 1 service agreement.", "Used in 1 preset."] });
    expect((await readBinMove(t.owner, { sectionIds: [t.foot.id] })).stops).toEqual([{ text: "ZZ foot is used in ZZ UX TEST Plain letter. Take it out of that template first.", links: [{ label: "ZZ UX TEST Plain letter", href: "/setup/templates/" + t.plain.id }] }]);
    expect(await readBinMove(t.owner, { sectionIds: [t.pastScope.id, t.oldScope.id, t.loose.id] })).toEqual({ stops: [], notes: ["ZZ old-scope: scope of ZZ Old service, an archived service.", "ZZ past-scope: scope in a service agreement."] });
    await expect(moveToBin(t.owner, { sectionIds: [t.loose.id, t.foot.id] })).rejects.toThrow("ZZ foot is used in ZZ UX TEST Plain letter.");
    await expect(moveToBin(t.owner, { sectionIds: [t.standard.id] })).rejects.toThrow("ZZ standard is used in ZZ UX TEST Standard resolutions.");
    await expect(moveToBin(t.owner, { sectionIds: [t.scope.id] })).rejects.toThrow("ZZ scope is the scope of work of Annual compliance.");
    expect(await db.templatePartial.count({ where: { workspaceId: t.ws.id, deletedAt: { not: null } } })).toBe(0);
    const before = await t.rows();
    const moved = await moveToBin(t.owner, { templateIds: [t.plain.id], sectionIds: [t.loose.id, t.foot.id, t.inner.id] });
    expect(moved).toMatchObject({ templates: 1, sections: 3 });
    await expect(moveToBin(t.owner, { templateIds: [t.plain.id] })).rejects.toThrow("This template is already in the recycle bin.");
    await undoBinGroup(t.owner, { groupId: moved.groupId });
    expect(await t.rows()).toEqual(before);
    await db.documentTemplatePreset.delete({ where: { id: preset.value.id } });
  });

  it("needs the delete permission of each kind, and whoever moved something may undo it without the bin's own", async () => {
    await expect(moveToBin(t.maker, { templateIds: [t.plain.id] })).rejects.toBeInstanceOf(PermissionError);
    await expect(moveToBin(agent(), { templateIds: [t.plain.id] })).rejects.toBeInstanceOf(PermissionError);
    const moved = await moveToBin(t.owner, { templateIds: [t.plain.id] });
    await expect(undoBinGroup(t.maker, { groupId: moved.groupId })).rejects.toBeInstanceOf(PermissionError);
    await expect(undoBinGroup(agent(), { groupId: moved.groupId })).rejects.toBeInstanceOf(PermissionError);
    await db.rolePermission.deleteMany({ where: { roleId: t.owner.roleId!, resource: "bin", action: "UPDATE" } });
    expect(await undoBinGroup(t.owner, { groupId: moved.groupId })).toMatchObject({ templates: 1 });
    await db.rolePermission.create({ data: { roleId: t.owner.roleId!, resource: "bin", action: "UPDATE" } });
  });
});

describe("what still points at a template in the recycle bin (integration)", () => {
  it("a saved draft names it and keeps the rest; a preset says what it is without", async () => {
    const state = { step: 3, steps: 3, templateIds: [t.plain.id, t.letter.id], companyIds: [t.companies[0]!.id], category: "All", query: "", masterValues: { "return.date": "2026-12-31" } };
    const draft = await saveWizardDraft(t.owner, { state });
    await savePreset(t.owner, { name: "ZZ UX TEST pack two", templateIds: [t.letter.id, t.plain.id, t.used.id] });
    await db.documentTemplate.update({ where: { id: t.used.id }, data: { isActive: false } });
    const moved = await moveToBin(t.owner, { templateIds: [t.plain.id] });
    const opened = await getWizardDraft(t.owner, draft.id);
    expect(opened.gone).toEqual([{ id: t.plain.id, name: "ZZ UX TEST Plain letter", why: "bin" }]);
    expect(opened.state).toMatchObject({ templateIds: state.templateIds, masterValues: state.masterValues });
    await expect(t.start([t.plain.id, t.letter.id])).rejects.toThrow("ZZ UX TEST Plain letter is in the recycle bin. Take it out of the documents to go on with the rest.");
    await t.start([t.letter.id]);
    const preset = (await listGenerationSources(t.owner)).presets.find((one) => one.name === "ZZ UX TEST pack two")!;
    expect(preset.templateIds).toEqual([t.letter.id, t.plain.id, t.used.id]);
    expect(preset.gone).toEqual([{ id: t.plain.id, name: "ZZ UX TEST Plain letter", why: "bin" }, { id: t.used.id, name: "ZZ UX TEST Used by an agreement", why: "off" }]);
    await undoBinGroup(t.owner, { groupId: moved.groupId });
    await db.documentTemplate.update({ where: { id: t.used.id }, data: { isActive: true } });
    expect((await getWizardDraft(t.owner, draft.id)).gone).toEqual([]);
  });

  it("an open run stops, names it and asks for another template, which it then makes; restored and tried again it goes on as it was", async () => {
    const step = await claimedRecordStep({ workspaceId: t.ws.id, ownerId: t.ownerId, trigger: "COMPANY_CREATED", subjectId: t.companies[0]!.id, actionType: "PREPARE_DOCUMENT", config: { templateIds: [t.plain.id], values: {} } });
    await db.automation.update({ where: { id: step.automationId }, data: { status: "PAUSED" } });
    await moveToBin(t.owner, { templateIds: [t.plain.id] });
    await expect(runPrepareDocumentStep(step.adapterInput)).rejects.toThrow("ZZ UX TEST Plain letter is in the recycle bin. Choose another template for this step, or restore it and press Retry.");
    const row = () => db.automationStepRun.findUniqueOrThrow({ where: { id: step.stepId } });
    expect((await row()).needsInput).toBe("template");
    await db.automationStepRun.update({ where: { id: step.stepId }, data: { status: "NEEDS_ATTENTION", claimToken: null, leaseExpiresAt: null, lastError: "ZZ" } });

    // What the resolution asks for, this step has no answer to.
    const choices = (await listRunTemplateChoices(t.owner))!;
    expect(choices.map((one) => one.id)).toContain(t.used.id);
    expect(choices.map((one) => one.id)).not.toContain(t.plain.id);
    await expect(resumeStepWithTemplate(t.owner, { stepRunId: step.stepId, templateId: t.resolution.id })).rejects.toThrow("also asks for");
    await expect(resumeStepWithTemplate(t.owner, { stepRunId: step.stepId, templateId: t.plain.id })).rejects.toThrow("ZZ UX TEST Plain letter is in the recycle bin.");
    await expect(resumeStepWithTemplate(t.maker, { stepRunId: step.stepId, templateId: t.used.id })).rejects.toBeInstanceOf(PermissionError);
    await expect(resumeStepWithTemplate(agent(), { stepRunId: step.stepId, templateId: t.used.id })).rejects.toBeInstanceOf(PermissionError);
    await resumeStepWithTemplate(t.owner, { stepRunId: step.stepId, templateId: t.used.id });
    expect(await row()).toMatchObject({ status: "PENDING", needsInput: null, lastError: null });
    await expect(resumeStepWithTemplate(t.owner, { stepRunId: step.stepId, templateId: t.used.id })).rejects.toThrow("not waiting for a template");
    const run = await db.automationRun.findUniqueOrThrow({ where: { id: step.runId } });
    const config = (run.definition as { steps: { config: { templateIds: string[] } }[] }).steps[0]!.config;
    expect(config.templateIds).toEqual([t.used.id]);

    await db.automationStepRun.update({ where: { id: step.stepId }, data: { status: "PROCESSING", claimToken: step.adapterInput.claim.claimToken, leaseExpiresAt: new Date(Date.now() + 60_000) } });
    await flagStepNeedsInput(step.adapterInput.ctx, step.adapterInput.claim, "company");
    const made = await runPrepareDocumentStep({ ...step.adapterInput, config });
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: made.outputRef! } })).templateId).toBe(t.used.id);
    await restoreTemplate(t.owner, { id: t.plain.id });
  });

  it("an automation turned on while its template is on its way to the recycle bin stays off", async () => {
    const row = await makeAutomation({ workspaceId: t.ws.id, ownerId: t.ownerId, trigger: "COMPANY_CREATED", status: "PAUSED" });
    await documentStep(row.id, t.used.id);
    let turning: Promise<unknown> = Promise.resolve();
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "Automation" WHERE "id" = ${row.id} FOR NO KEY UPDATE`;
      turning = enableAutomation(t.owner, { automationId: row.id }).catch((err: unknown) => err);
      await waitForLock(tx);
      await tx.documentTemplate.update({ where: { id: t.used.id }, data: { deletedAt: new Date() } });
    });
    const refused = await turning;
    expect(refused).toBeInstanceOf(ConflictError);
    expect((refused as Error).message).toContain("in the recycle bin");
    expect((await db.automation.findUniqueOrThrow({ where: { id: row.id } })).status).toBe("PAUSED");
    await expect(enableAutomation(t.owner, { automationId: row.id })).rejects.toMatchObject({ problems: ["ZZ UX TEST Used by an agreement is in the recycle bin. Choose another template in the document step."] });
    await restoreTemplate(t.owner, { id: t.used.id });
  });

  it("a service cannot take a scope that is on its way to the recycle bin", async () => {
    let making: Promise<unknown> = Promise.resolve();
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "TemplatePartial" WHERE "id" = ${t.loose.id} FOR NO KEY UPDATE`;
      making = createServiceVariant(t.owner, { familyId: t.catalog.family.id, code: "zz-late", name: "ZZ Late", serviceCadence: "ANNUALLY", sowPartialId: t.loose.id }).catch((err: unknown) => err);
      await waitForLock(tx);
      await tx.templatePartial.update({ where: { id: t.loose.id }, data: { deletedAt: new Date() } });
    });
    expect(((await making) as Error).message).toBe("The scope of work ZZ loose is in the recycle bin. Restore it there, or choose another.");
    await db.templatePartial.update({ where: { id: t.loose.id }, data: { deletedAt: null } });
  });

  it("Score is not offered it, is told where it is, and a proposal to delete it again says that it is there", async () => {
    const asked = { q: "Used by an agreement" };
    const offered = async () => (await listTemplatesTool.run(t.owner, asked)) as { id: string }[];
    expect(await offered()).toHaveLength(1);
    const fields = [{ fieldKey: "delete.record", incomingValue: "ZZ" }];
    const propose = (kind: string, id: string) => applyRecordDelete(t.owner, { changes: { kind, id } } as never, fields as never);
    const on = await makeAutomation({ workspaceId: t.ws.id, ownerId: t.ownerId, trigger: "COMPANY_CREATED" });
    await documentStep(on.id, t.used.id);
    // An approved proposal is held to the same rule as a person's own move.
    await expect(propose("template", t.used.id)).rejects.toThrow(on.name + " is on and uses ZZ UX TEST Used by an agreement.");
    await db.automation.update({ where: { id: on.id }, data: { status: "PAUSED" } });
    await propose("template", t.used.id);
    expect(await offered()).toEqual([]);
    await expect(generateAgentDocument(agent(), { templateId: t.used.id, companyId: t.companies[0]!.id, answers: {} })).rejects.toThrow("ZZ UX TEST Used by an agreement is in the recycle bin. Use list_templates to choose another.");
    await expect(propose("template", t.used.id)).rejects.toThrow("This template is already in the recycle bin.");
    await expect(propose("partial", t.scope.id)).rejects.toThrow("scope of work of Annual compliance");
    await propose("partial", t.loose.id);
    await expect(createServiceVariant(t.owner, { familyId: t.catalog.family.id, code: "zz-score", name: "ZZ Score", serviceCadence: "ANNUALLY", sowPartialId: t.loose.id })).rejects.toThrow("The scope of work ZZ loose is in the recycle bin.");
  });
});
