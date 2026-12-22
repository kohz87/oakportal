import "./load-test-env";
import { randomUUID } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { findEnableProblems } from "@/server/automations/find-enable-problems";
import { runWorkspaceAutomations } from "@/server/automations/run/run-workspace-automations";
import { runPrepareDocumentStep } from "@/server/automations/actions/documents/run-prepare-document-step";
import { runStartTaskStep } from "@/server/automations/actions/tasks/run-start-task-step";
import { problemsForPrepareDocument } from "@/server/automations/problems-for-prepare-document";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { makeAutomation } from "./helpers/make-automation";
import { AUTOMATION_GRANTS, makeBuilderFixture } from "./helpers/make-builder-fixture";

// What the document and task steps may read, how they word an answer, and what they refuse. PDF mocked; made-up data only.
const pdf = vi.hoisted(() => ({ htmlToPdf: vi.fn(async () => Buffer.from("%PDF-1.4 ZZ UX TEST")) }));
vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: pdf.htmlToPdf }));

const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

const OWNER_GRANTS: [string, "READ" | "CREATE" | "UPDATE"][] = [
  ["companies", "READ"],
  ["generation", "CREATE"],
  ["generation", "UPDATE"],
  ["templates", "READ"],
  ["tasks", "CREATE"],
];

async function setup(label: string, without: string[] = []) {
  const grants = [...AUTOMATION_GRANTS, ...OWNER_GRANTS].filter(([resource, action]) => !without.includes(resource + ":" + action));
  const fx = await makeBuilderFixture(label, grants);
  workspaces.push(fx.workspaceId);
  return fx;
}

function makeTemplate(workspaceId: string, userId: string, placeholders: string[]) {
  return db.documentTemplate.create({
    data: {
      workspaceId,
      name: "ZZ UX TEST Access Letter " + randomUUID().slice(0, 6),
      content: placeholders.map((key) => "<p>" + key + ": {{" + key + "}}</p>").join(""),
      placeholders,
      createdById: userId,
      isActive: true,
    },
  });
}

async function publishedPipeline(workspaceId: string) {
  const pipeline = await db.taskPipeline.create({ data: { workspaceId, name: "ZZ UX TEST Access Pipeline" } });
  await db.taskPipelineVersion.create({ data: { workspaceId, pipelineId: pipeline.id, version: 1, publishedAt: new Date() } });
  return pipeline;
}

const FORMS_PROBLEM = "You need permission to see forms and their answers to turn on ";

describe("an owner who cannot read forms", () => {
  it("is told so when turning on a step that reads answers", async () => {
    const fx = await setup("access-enable", ["forms:READ"]);
    const template = await makeTemplate(fx.workspaceId, fx.staff.userId, ["client_name"]);
    const pipeline = await publishedPipeline(fx.workspaceId);
    const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, status: "DRAFT" });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 0, actionType: "PREPARE_DOCUMENT", config: { templateIds: [template.id], values: { client_name: "answer:name" } } } });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 1, actionType: "START_TASK", config: { pipelineId: pipeline.id, titleTemplate: "{{form.title}}", priority: "MEDIUM" } } });

    const problems = await findEnableProblems(fx.staff.ctx, automation.id);

    expect(problems).toContain(FORMS_PROBLEM + "Prepare a document.");
  });

  it("has the automation paused when a step that reads answers runs", async () => {
    const fx = await setup("access-run", ["forms:READ"]);
    const pipeline = await publishedPipeline(fx.workspaceId);
    const automation = await makeAutomation({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId });
    await db.automationStep.create({ data: { workspaceId: fx.workspaceId, automationId: automation.id, position: 0, actionType: "START_TASK", config: { pipelineId: pipeline.id, titleTemplate: "{{answer.name}}", priority: "MEDIUM" } } });
    const response = await fx.addResponse({ answers: { name: "ZZ UX TEST Client" } });
    await db.automationEvent.create({ data: { workspaceId: fx.workspaceId, trigger: "FORM_SUBMITTED", eventKey: randomUUID(), subjectId: response.id, formId: fx.formId, actorType: "SYSTEM", actorName: "ZZ UX TEST" } });

    await runWorkspaceAutomations(makeSystemCtx(fx.workspaceId, "Automations", []), new Date(Date.now() + 1000));

    expect((await db.automation.findFirstOrThrow({ where: { id: automation.id } })).status).toBe("PAUSED");
    const step = await db.automationStepRun.findFirstOrThrow({ where: { workspaceId: fx.workspaceId } });
    expect(step.lastError).toContain("no longer has");
    expect(await db.task.count({ where: { workspaceId: fx.workspaceId } })).toBe(0);
  });
});

// Questions whose stored answer is not what the client saw, and an ID number question, which is never printed.
async function addQuestions(workspaceId: string, formId: string) {
  const choices = { choices: [{ value: "sole_proprietor", label: "Sole proprietor (one owner)" }, { value: "pte_ltd", label: "Private limited company" }] };
  const questions = [
    { key: "kind", type: "SINGLE_CHOICE", label: "Kind of business", options: choices },
    { key: "kinds", type: "MULTIPLE_CHOICE", label: "Kinds wanted", options: choices },
    { key: "started", type: "SHORT_TEXT", label: "Start date" },
    { key: "idno", type: "SHORT_TEXT", label: "ID number" },
  ];
  for (const [index, question] of questions.entries()) {
    await db.formField.create({ data: { workspaceId, formId, position: 10 + index, ...question } as never });
  }
}

const ANSWERS = { kind: "sole_proprietor", kinds: ["sole_proprietor", "pte_ltd"], started: "2026-12-21", idno: { masked: "S****000Z", encrypted: "zz" } };

describe("answers are worded as the response page words them", () => {
  it("drafts choice labels and a written date, and never an ID number answer", async () => {
    const fx = await setup("access-words");
    await addQuestions(fx.workspaceId, fx.formId);
    const template = await makeTemplate(fx.workspaceId, fx.staff.userId, ["kind", "kinds", "started"]);
    const response = await fx.addResponse({ answers: ANSWERS, companyId: fx.staff.company.id });
    const base = { workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED" as const, formId: fx.formId, subjectId: response.id, actionType: "PREPARE_DOCUMENT" as const };
    const step = await claimedRecordStep({ ...base, config: { templateIds: [template.id], values: { kind: "answer:kind", kinds: "answer:kinds", started: "answer:started" } } });

    const out = await runPrepareDocumentStep(step.adapterInput);

    const { content } = await db.generatedDocument.findFirstOrThrow({ where: { id: out.outputRef } });
    expect(content).toContain("kind: Sole proprietor (one owner)");
    expect(content).toContain("kinds: Sole proprietor (one owner), Private limited company");
    expect(content).toContain("started: 21 Dec 2026");

    const refused = await claimedRecordStep({ ...base, config: { templateIds: [template.id], values: { kind: "answer:idno", kinds: "answer:kinds", started: "answer:started" } } });
    await expect(runPrepareDocumentStep(refused.adapterInput)).rejects.toThrow("There is no answer yet for: kind.");
  });

  it("words a task title the same way, and leaves an ID number out", async () => {
    const fx = await setup("access-title");
    await addQuestions(fx.workspaceId, fx.formId);
    const pipeline = await publishedPipeline(fx.workspaceId);
    const response = await fx.addResponse({ answers: ANSWERS, companyId: fx.staff.company.id });
    const step = await claimedRecordStep({
      workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, subjectId: response.id, actionType: "START_TASK",
      config: { pipelineId: pipeline.id, titleTemplate: "{{answer.kind}} from {{answer.started}} {{answer.idno}}", priority: "MEDIUM" },
    });

    const out = await runStartTaskStep(step.adapterInput);

    expect((await db.task.findFirstOrThrow({ where: { id: out.outputRef } })).title).toBe("Sole proprietor (one owner) from 21 Dec 2026");
  });

  it("refuses a typed passport number in a task title", async () => {
    const fx = await setup("access-passport");
    const pipeline = await publishedPipeline(fx.workspaceId);
    const response = await fx.addResponse({ answers: { name: "K1234567" }, companyId: fx.staff.company.id });
    const step = await claimedRecordStep({
      workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, subjectId: response.id, actionType: "START_TASK",
      config: { pipelineId: pipeline.id, titleTemplate: "{{answer.name}}", priority: "MEDIUM" },
    });

    await expect(runStartTaskStep(step.adapterInput)).rejects.toThrow("The task title would show an ID number");
  });
});

describe("a template that lost a placeholder", () => {
  it("still runs: the settings no template asks for are left out", async () => {
    const fx = await setup("access-extra");
    const template = await makeTemplate(fx.workspaceId, fx.staff.userId, ["client_name"]);
    const response = await fx.addResponse({ answers: {}, companyId: fx.staff.company.id });
    const config = { templateIds: [template.id], values: { client_name: "const:ZZ UX TEST", gone: "answer:gone" } };
    const step = await claimedRecordStep({ workspaceId: fx.workspaceId, ownerId: fx.staff.userId, trigger: "FORM_SUBMITTED", formId: fx.formId, subjectId: response.id, actionType: "PREPARE_DOCUMENT", config });

    expect(await problemsForPrepareDocument(fx.staff.ctx, "FORM_SUBMITTED", config)).toEqual([]);
    expect((await runPrepareDocumentStep(step.adapterInput)).outputKind).toBe("generatedDocument");
  });

  it("is told at turn on about a fixed text that holds an ID number", async () => {
    const fx = await setup("access-fixed");
    const template = await makeTemplate(fx.workspaceId, fx.staff.userId, ["client_name"]);
    const config = { templateIds: [template.id], values: { client_name: "const:K1234567" } };

    expect((await problemsForPrepareDocument(fx.staff.ctx, "FORM_SUBMITTED", config)).join(" ")).toContain("The fixed text for client_name");
  });
});
