import "./load-test-env";
import { randomUUID } from "node:crypto";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { idForEffect } from "@/server/automations/run/id-for-effect";
import { markStepNeedsAttention } from "@/server/automations/run/mark-step-needs-attention";
import { runPrepareDocumentStep, NEEDS_COMPANY_TEXT } from "@/server/automations/actions/documents/run-prepare-document-step";
import { startBatchOnce } from "@/server/automations/actions/documents/start-batch-once";
import { resumeStepWithCompany } from "@/server/automations/resume-step-with-company";
import { problemsForPrepareDocument } from "@/server/automations/problems-for-prepare-document";
import { getAutomationRun } from "@/server/automations/get-automation-run";
import { listDocumentVersions } from "@/server/generation/versions/list-document-versions";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { AUTOMATION_GRANTS, makeBuilderFixture } from "./helpers/make-builder-fixture";
import { makeRecordCompany } from "./helpers/make-record-company";

// "Prepare a document": a draft only, one batch per step even after a crash, the company asked for when none is known, and the enable checks.
// The PDF is mocked; no network. Made-up data only.
const pdf = vi.hoisted(() => ({ htmlToPdf: vi.fn() }));
vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: pdf.htmlToPdf }));

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});
beforeEach(() => {
  pdf.htmlToPdf.mockReset();
  pdf.htmlToPdf.mockResolvedValue(Buffer.from("%PDF-1.4 ZZ UX TEST"));
});

// A staff member who can also read and choose companies, so "Choose company" can be tried.
async function setup(label: string, more: typeof AUTOMATION_GRANTS = []) {
  const fx = await makeBuilderFixture(label, [...AUTOMATION_GRANTS, ["companies", "READ"], ...more]);
  workspaces.push(fx.workspaceId);
  return fx;
}

function makeTemplate(workspaceId: string, userId: string, name: string) {
  return db.documentTemplate.create({
    data: { workspaceId, name, content: "<p>Dear {{client_name}}</p>", placeholders: ["client_name"], createdById: userId, isActive: true },
  });
}

function prepareStep(fx: { workspaceId: string; staff: { userId: string }; formId: string }, subjectId: string, templateId: string) {
  return claimedRecordStep({
    workspaceId: fx.workspaceId,
    ownerId: fx.staff.userId,
    trigger: "FORM_SUBMITTED",
    formId: fx.formId,
    subjectId,
    actionType: "PREPARE_DOCUMENT",
    config: { templateIds: [templateId], values: { client_name: "answer:client_name" } },
  });
}

describe("prepare a document", () => {
  it("makes a DRAFT with its PDF, and nothing is finalised, filed or sent", async () => {
    const fx = await setup("prep-draft");
    const template = await makeTemplate(fx.workspaceId, fx.staff.userId, "ZZ UX TEST Letter");
    const response = await fx.addResponse({ answers: { client_name: "ZZ UX TEST Client" }, companyId: fx.staff.company.id });
    const step = await prepareStep(fx, response.id, template.id);

    const out = await runPrepareDocumentStep(step.adapterInput);

    expect(out.outputKind).toBe("generatedDocument");
    const doc = await db.generatedDocument.findFirstOrThrow({ where: { id: out.outputRef } });
    expect(doc.status).toBe("DRAFT");
    expect(doc.finalizedAt).toBeNull();
    expect(await db.esigningEnvelope.count({ where: { workspaceId: fx.workspaceId } })).toBe(0);
  });

  it("a missing answer holds the step up only when a section that is on prints it", async () => {
    const fx = await setup("prep-sections");
    const text = (value: string) => ({ type: "paragraph", content: [{ type: "text", text: value }] });
    const section = (id: string, use: SectionAttrs["use"], value: string, rule: SectionAttrs["rule"] = null) => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, use), rule }, content: [text(value)] });
    const template = await db.documentTemplate.create({
      data: {
        workspaceId: fx.workspaceId, name: "ZZ UX TEST Sections", content: "", createdById: fx.staff.userId, isActive: true, placeholders: [],
        contentJson: { type: "doc", content: [section("open", "required", "Dear {{client_name}}"), section("extra", "off", "Because {{reason}}", { field: "client_name", op: "equals", value: "ZZ Needs It" })] },
      },
    });
    for (const [name, held] of [["ZZ Plain", false], ["ZZ Needs It", true]] as const) {
      const response = await fx.addResponse({ answers: { client_name: name }, companyId: fx.staff.company.id });
      const { adapterInput } = await prepareStep(fx, response.id, template.id);
      const config = { templateIds: [template.id], values: { client_name: "answer:client_name", reason: "answer:reason" } };
      const run = runPrepareDocumentStep({ ...adapterInput, config });
      if (held) await expect(run).rejects.toThrow("There is no answer yet for: reason.");
      else await expect(run).resolves.toMatchObject({ outputKind: "generatedDocument" });
    }
  });

  it("a saved text for the resolutions still prints once the template has resolutions of its own, and they never stand in for it", async () => {
    const fx = await setup("prep-resolutions");
    const text = (value: string) => ({ type: "paragraph", content: [{ type: "text", text: value }] });
    const template = await db.documentTemplate.create({
      data: {
        workspaceId: fx.workspaceId, name: "ZZ UX TEST Resolutions", content: "", createdById: fx.staff.userId, isActive: true, placeholders: [], category: "RESOLUTION",
        contentJson: { type: "doc", content: [{ type: "oakSection", attrs: { ...newSectionAttrs("slot", "ZZ slot", "required"), repeat: "resolutions", numbered: true }, content: [text("{{resolution.heading}}"), text("{{resolution.wording}}")] }] },
        resolutionPreset: { subject: "", sections: [{ id: "one", kind: "CUSTOM", heading: "ZZ STANDARD", body: "RESOLVED by {{custom.chair}}." }] },
      },
    });
    const run = async (answers: Record<string, string>, values: Record<string, string>) => {
      const response = await fx.addResponse({ answers, companyId: fx.staff.company.id });
      const { adapterInput } = await prepareStep(fx, response.id, template.id);
      const config = { templateIds: [template.id], values };
      return { problems: await problemsForPrepareDocument(fx.staff.ctx, "FORM_SUBMITTED", config), made: runPrepareDocumentStep({ ...adapterInput, config }).then(async (out) => (await db.generatedDocument.findUniqueOrThrow({ where: { id: out.outputRef! } })).content) };
    };
    const saved = await run({ client_name: "## ZZ TYPED\nRESOLVED to say thanks." }, { "resolution.items": "answer:client_name" });
    const content = await saved.made;
    expect(saved.problems).toEqual([]);
    expect(content).toContain("RESOLVED to say thanks.");
    expect(content).not.toContain("ZZ STANDARD");
    await expect((await run({}, { "resolution.items": "answer:client_name" })).made).rejects.toThrow("There is no answer yet for: resolution.items.");
    // Without that text the step gives what the template's own ask.
    const standard = await run({ client_name: "ZZ Chair" }, { "custom.chair": "answer:client_name" });
    expect(await standard.made).toContain("RESOLVED by ZZ Chair.");
    const none = await run({}, {});
    expect(none.problems).toEqual(["Map these placeholders in the document step: custom.chair."]);
    await expect(none.made).rejects.toThrow("custom.chair");
  });

  it("after a crash that came after the batch was saved, the retry renders the same document, once", async () => {
    const fx = await setup("prep-retry");
    const template = await makeTemplate(fx.workspaceId, fx.staff.userId, "ZZ UX TEST Retry Letter");
    const response = await fx.addResponse({ answers: { client_name: "ZZ UX TEST Client" }, companyId: fx.staff.company.id });
    const step = await prepareStep(fx, response.id, template.id);
    // The first try fails while rendering: the batch and its document are already saved.
    pdf.htmlToPdf.mockRejectedValueOnce(new Error("ZZ UX TEST render failed"));
    await expect(runPrepareDocumentStep(step.adapterInput)).rejects.toThrow();

    const retry = await runPrepareDocumentStep(step.adapterInput);

    const batchId = idForEffect(step.effectKey, "batch");
    expect(await db.documentGenerationBatch.count({ where: { id: batchId } })).toBe(1);
    expect(await db.generatedDocument.count({ where: { workspaceId: fx.workspaceId, templateId: template.id } })).toBe(1);
    expect((await db.generatedDocument.findFirstOrThrow({ where: { id: retry.outputRef } })).status).toBe("DRAFT");
  });

  // Regression: a step whose template could not be printed was refused on every Retry, also when the template was put right.
  it("a template that was put right in Setup is taken as it is now by the retry", async () => {
    const fx = await setup("prep-renew", [["generation", "READ"]]);
    const text = (value: string) => ({ type: "paragraph", content: [{ type: "text", text: value }] });
    const contentOf = (...lines: string[]) => ({ type: "doc", content: [{ type: "oakSection", attrs: newSectionAttrs("open", "ZZ open", "on"), content: lines.map(text) }] });
    await db.templatePartial.create({ data: { workspaceId: fx.workspaceId, name: "zz-inner", displayName: "ZZ inner", content: "<p>inner words</p>", contentJson: { type: "doc", content: [text("inner words")] }, placeholders: [], createdById: fx.staff.userId } });
    const [plain, stray, right] = [contentOf("Dear {{client_name}}"), contentOf("Dear {{client_name}}", "ZZ see {{> zz-inner}} here"), contentOf("Dear {{client_name}}", "{{> zz-inner}}")];
    const template = await db.documentTemplate.create({ data: { workspaceId: fx.workspaceId, name: "ZZ UX TEST Renew", content: "", contentJson: plain, createdById: fx.staff.userId, isActive: true, placeholders: [] } });
    const { category, compositionType, pageSize, name, version } = template;
    const keep = (at: number, contentJson: object) => db.documentTemplateVersion.create({ data: { workspaceId: fx.workspaceId, templateId: template.id, version: at, name, category, compositionType, pageSize, content: "", contentJson, reason: "EDITED" } });
    const response = await fx.addResponse({ answers: { client_name: "ZZ UX TEST Client" }, companyId: fx.staff.company.id });
    const step = await prepareStep(fx, response.id, template.id);
    pdf.htmlToPdf.mockRejectedValueOnce(new Error("ZZ UX TEST render failed"));
    await expect(runPrepareDocumentStep(step.adapterInput)).rejects.toThrow();
    // The text it was started with is one that was stored before such a link was refused.
    await db.documentTemplateVersion.deleteMany({ where: { templateId: template.id } });
    await keep(version, stray);
    await db.documentTemplate.update({ where: { id: template.id }, data: { contentJson: stray } });
    await expect(runPrepareDocumentStep(step.adapterInput)).rejects.toThrow("stands among other words");
    await db.documentTemplate.update({ where: { id: template.id }, data: { contentJson: right, version: version + 1 } });
    await keep(version + 1, right);

    const out = await runPrepareDocumentStep(step.adapterInput);
    const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: out.outputRef! } });
    expect(content).toContain("inner words");
    expect(content).toContain("ZZ UX TEST Client");
    expect(await db.generatedDocument.count({ where: { workspaceId: fx.workspaceId } })).toBe(1);

    // Whoever looks at the run or at the document's history reads that it is another text than the one the batch was started with.
    const told = "Made from version " + (version + 1) + " of the template; version " + version + " couldn't be printed";
    expect((await listDocumentVersions(fx.staff.ctx, out.outputRef!)).map(({ renewed }) => renewed)).toEqual([told]);
    await db.automationStepRun.updateMany({ where: { runId: step.adapterInput.runId }, data: { status: "SUCCEEDED", outputKind: out.outputKind, outputRef: out.outputRef } });
    expect((await getAutomationRun(fx.staff.ctx, { runId: step.adapterInput.runId })).steps[0]!.outputFrom).toBe(told);
  });

  // Regression: the retry took a text that asks for more than the step gives, and ended as done with "chair" printed in the draft.
  it("a template that was put right is taken only when a new step could take it", async () => {
    const fx = await setup("prep-renew-checks");
    const contentOf = (...lines: string[]) => ({ type: "doc", content: [{ type: "oakSection", attrs: newSectionAttrs("open", "ZZ open", "on"), content: lines.map((value) => ({ type: "paragraph", content: [{ type: "text", text: value }] })) }] });
    await db.templatePartial.create({ data: { workspaceId: fx.workspaceId, name: "zz-inner", displayName: "ZZ inner", content: "<p>inner words</p>", contentJson: { type: "doc", content: contentOf("inner words").content[0]!.content }, placeholders: [], createdById: fx.staff.userId } });
    const stray = contentOf("Dear {{client_name}}", "ZZ see {{> zz-inner}} here");
    const template = await db.documentTemplate.create({ data: { workspaceId: fx.workspaceId, name: "ZZ UX TEST Renew checks", content: "", contentJson: contentOf("Dear {{client_name}}"), createdById: fx.staff.userId, isActive: true, placeholders: [] } });
    const { category, compositionType, pageSize, name, version } = template;
    const response = await fx.addResponse({ answers: { client_name: "ZZ UX TEST Client" }, companyId: fx.staff.company.id });
    const step = await prepareStep(fx, response.id, template.id);
    pdf.htmlToPdf.mockRejectedValueOnce(new Error("ZZ UX TEST render failed"));
    await expect(runPrepareDocumentStep(step.adapterInput)).rejects.toThrow();
    await db.documentTemplateVersion.deleteMany({ where: { templateId: template.id } });
    const keep = async (at: number, contentJson: object) => {
      await db.documentTemplateVersion.create({ data: { workspaceId: fx.workspaceId, templateId: template.id, version: at, name, category, compositionType, pageSize, content: "", contentJson, reason: "EDITED" } });
      await db.documentTemplate.update({ where: { id: template.id }, data: { contentJson, version: at } });
    };
    await keep(version, stray);
    await keep(version + 1, contentOf("Dear {{client_name}}", "{{> zz-inner}}", "ZZ chair {{chair}} signs"));
    const item = () => db.documentGenerationBatchItem.findFirstOrThrow({ where: { workspaceId: fx.workspaceId } });
    await expect(runPrepareDocumentStep(step.adapterInput)).rejects.toThrow("Map these placeholders in the step: chair.");
    expect(await item()).toMatchObject({ templateVersion: version });
    const run = (chair: string) => runPrepareDocumentStep({ ...step.adapterInput, config: { templateIds: [template.id], values: { client_name: "answer:client_name", chair } } });
    await expect(run("answer:nobody")).rejects.toThrow("There is no answer yet for: chair.");
    expect(await item()).toMatchObject({ templateVersion: version });
    // Mapped since, the new question has its answer too, though the batch was started without it.
    const { content } = await db.generatedDocument.findUniqueOrThrow({ where: { id: (await run("const:ZZ Chairperson")).outputRef! } });
    expect(content.replace(/<[^>]*>/g, "")).toContain("ZZ chair ZZ Chairperson signs");
  });

  it("starting the same batch twice makes one batch (the second meets the unique id)", async () => {
    const fx = await setup("prep-twice");
    const template = await makeTemplate(fx.workspaceId, fx.staff.userId, "ZZ UX TEST Twice Letter");
    const response = await fx.addResponse({ answers: { client_name: "ZZ UX TEST Client" }, companyId: fx.staff.company.id });
    const step = await prepareStep(fx, response.id, template.id);
    const input = { batchId: idForEffect(step.effectKey, "batch"), claim: step.adapterInput.claim, templateIds: [template.id], companyId: fx.staff.company.id, masterValues: { client_name: "ZZ UX TEST Client" } };

    expect(await startBatchOnce(step.adapterInput.ctx, input)).toBe("made");
    expect(await startBatchOnce(step.adapterInput.ctx, input)).toBe("existed");
    expect(await db.documentGenerationBatch.count({ where: { id: input.batchId } })).toBe(1);
  });

  it("with no company, the step waits for one; choosing a company resumes it with that company", async () => {
    const fx = await setup("prep-company");
    const template = await makeTemplate(fx.workspaceId, fx.staff.userId, "ZZ UX TEST Company Letter");
    // The response has no company: the fixture gives responses one unless told otherwise.
    const response = await fx.addResponse({ answers: { client_name: "ZZ UX TEST Client" }, companyId: null });
    const step = await prepareStep(fx, response.id, template.id);

    await expect(runPrepareDocumentStep(step.adapterInput)).rejects.toThrow(NEEDS_COMPANY_TEXT);
    expect((await db.automationStepRun.findFirstOrThrow({ where: { id: step.stepId } })).needsInput).toBe("company");
    expect(await db.documentGenerationBatch.count({ where: { id: idForEffect(step.effectKey, "batch") } })).toBe(0);
    // The runner sends the step to Needs attention.
    await markStepNeedsAttention(step.adapterInput.ctx, { id: step.stepId, runId: step.runId, claimToken: step.adapterInput.claim.claimToken }, NEEDS_COMPANY_TEXT, "VALIDATION", new Date());

    const chosen = await makeRecordCompany(fx.workspaceId, "ZZ UX TEST Chosen Co");
    await resumeStepWithCompany(fx.staff.ctx, { stepRunId: step.stepId, companyId: chosen.id });
    const resumed = await db.automationStepRun.findFirstOrThrow({ where: { id: step.stepId } });
    expect(resumed.status).toBe("PENDING");
    expect(resumed.needsInput).toBeNull();
    const audits = await db.auditLog.findMany({ where: { workspaceId: fx.workspaceId, action: "AUTOMATION_COMPANY_CHOSEN" } });
    expect(audits).toHaveLength(1);

    // The runner takes the step again with the choice in its settings.
    const claimToken = randomUUID();
    await db.automationStepRun.update({ where: { id: step.stepId }, data: { status: "PROCESSING", claimToken, leaseExpiresAt: new Date(Date.now() + 60_000) } });
    const run = await db.automationRun.findFirstOrThrow({ where: { id: step.runId } });
    const definition = run.definition as { steps: { config: Record<string, unknown> }[] };
    const out = await runPrepareDocumentStep({ ...step.adapterInput, config: definition.steps[0]!.config, claim: { stepRunId: step.stepId, claimToken } });
    const doc = await db.generatedDocument.findFirstOrThrow({ where: { id: out.outputRef } });
    expect(doc.companyId).toBe(chosen.id);
    expect(doc.status).toBe("DRAFT");
  });

  it("refuses to turn on a step with an unmapped placeholder", async () => {
    const fx = await setup("prep-enable");
    const template = await makeTemplate(fx.workspaceId, fx.staff.userId, "ZZ UX TEST Enable Letter");
    const problems = await problemsForPrepareDocument(fx.staff.ctx, "FORM_SUBMITTED", { templateIds: [template.id], values: {} });
    expect(problems.join(" ")).toContain("client_name");
    const mapped = await problemsForPrepareDocument(fx.staff.ctx, "FORM_SUBMITTED", { templateIds: [template.id], values: { client_name: "answer:client_name" } });
    expect(mapped).toEqual([]);
  });

  it("refuses a form answer as a source on a trigger that has no response", async () => {
    const fx = await setup("prep-trigger");
    const template = await makeTemplate(fx.workspaceId, fx.staff.userId, "ZZ UX TEST Trigger Letter");
    const problems = await problemsForPrepareDocument(fx.staff.ctx, "ENVELOPE_COMPLETED", { templateIds: [template.id], values: { client_name: "answer:client_name" } });
    expect(problems.join(" ")).toContain("form answer");
  });
});
