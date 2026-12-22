import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { runPrepareDocumentStep } from "@/server/automations/actions/documents/run-prepare-document-step";
import { runStartTaskStep } from "@/server/automations/actions/tasks/run-start-task-step";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { AUTOMATION_GRANTS, makeBuilderFixture } from "./helpers/make-builder-fixture";

// An ID number kept inside a list row (as imported responses keep it) reaches neither a draft nor a task title, even when its shape is not one
// that masking knows. The PDF is mocked; no network. Made-up data only.
vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: vi.fn(async () => Buffer.from("%PDF-1.4 ZZ UX TEST")) }));

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

// A response whose list question holds one row with an ID number in it.
async function responseWithIdRow(label: string, row: Record<string, string> = { idNumber: "900101-14-5678", passport_no: "561234567" }) {
  const fx = await makeBuilderFixture(label, [...AUTOMATION_GRANTS, ["companies", "READ"], ["tasks", "READ"], ["pipelines", "READ"]]);
  workspaces.push(fx.workspaceId);
  await db.formField.create({ data: { workspaceId: fx.workspaceId, formId: fx.formId, type: "SHORT_TEXT", key: "officers", label: "Officers", position: 8 } });
  const response = await fx.addResponse({
    answers: { officers: [{ fullName: "ZZ UX TEST Lee", ...row }] },
    companyId: fx.staff.company.id,
  });
  return { fx, response };
}

// Keys written as words, and as one word, as imported or hand-built lists have them. financialYearEnd names no ID and is kept.
const ROWS: [string, Record<string, string>][] = [
  ["words", { idNumber: "900101-14-5678", passport_no: "561234567", financialYearEnd: "31 December" }],
  ["oneword", { NRICNo: "900101-14-5678", FINNo: "561234567", PASSPORTNO: "561234567", passportno: "900101-14-5678", financialYearEnd: "31 December" }],
];

describe.each(ROWS)("an ID number inside a list row, keys %s", (label, row) => {
  it("is not written into a draft", async () => {
    const { fx, response } = await responseWithIdRow("id-row-draft-" + label, row);
    const template = await db.documentTemplate.create({
      data: { workspaceId: fx.workspaceId, name: "ZZ UX TEST Officers letter", content: "<p>{{officer_list}}</p>", placeholders: ["officer_list"], createdById: fx.staff.userId, isActive: true },
    });
    const step = await claimedRecordStep({
      workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, subjectId: response.id,
      actionType: "PREPARE_DOCUMENT", config: { templateIds: [template.id], values: { officer_list: "answer:officers" } },
    });

    const out = await runPrepareDocumentStep(step.adapterInput);

    const doc = await db.generatedDocument.findFirstOrThrow({ where: { id: out.outputRef } });
    expect(doc.content).toContain("ZZ UX TEST Lee");
    expect(doc.content).toContain("31 December");
    expect(doc.content).not.toContain("900101");
    expect(doc.content).not.toContain("561234567");
  });

  it("is not written into a task title", async () => {
    const { fx, response } = await responseWithIdRow("id-row-title-" + label, row);
    const pipeline = await db.taskPipeline.create({ data: { workspaceId: fx.workspaceId, name: "ZZ UX TEST Officers pipeline" } });
    await db.taskPipelineVersion.create({ data: { workspaceId: fx.workspaceId, pipelineId: pipeline.id, version: 1, publishedAt: new Date() } });
    const step = await claimedRecordStep({
      workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, subjectId: response.id,
      actionType: "START_TASK", config: { pipelineId: pipeline.id, titleTemplate: "{{answer.officers}}", priority: "MEDIUM" },
    });

    const out = await runStartTaskStep(step.adapterInput);

    const task = await db.task.findFirstOrThrow({ where: { id: out.outputRef } });
    expect(task.title).toContain("ZZ UX TEST Lee");
    expect(task.title).toContain("31 December");
    expect(task.title).not.toContain("900101");
    expect(task.title).not.toContain("561234567");
  });
});

describe("an ID number in a list row under a key that names no ID", () => {
  it("shows only the mask for an NRIC under a key that names no ID", async () => {
    const { fx, response } = await responseWithIdRow("id-row-mask", { ref: "S1234567D" });
    const pipeline = await db.taskPipeline.create({ data: { workspaceId: fx.workspaceId, name: "ZZ UX TEST Mask pipeline" } });
    await db.taskPipelineVersion.create({ data: { workspaceId: fx.workspaceId, pipelineId: pipeline.id, version: 1, publishedAt: new Date() } });
    const step = await claimedRecordStep({
      workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, subjectId: response.id,
      actionType: "START_TASK", config: { pipelineId: pipeline.id, titleTemplate: "{{answer.officers}}", priority: "MEDIUM" },
    });

    const out = await runStartTaskStep(step.adapterInput);

    const task = await db.task.findFirstOrThrow({ where: { id: out.outputRef } });
    expect(task.title).toContain("567D");
    expect(task.title).not.toContain("S1234567D");
  });
});
