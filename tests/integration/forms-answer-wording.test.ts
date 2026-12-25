import "./load-test-env";
import JSZip from "jszip";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { readAnswerTexts } from "@/server/automations/actions/documents/read-answer-texts";
import { loadFormQuestions } from "@/server/forms/asked/load-form-questions";
import { exportResponses } from "@/server/forms/export/export-responses";
import { getSubmission } from "@/server/forms/get-submission";
import { listSubmissions } from "@/server/forms/list-submissions";
import { loadResponsePdfData } from "@/server/forms/pdf/load-response-pdf-data";
import { questionVersion } from "@/server/forms/question-version";
import { removeFormField } from "@/server/forms/remove-form-field";
import { reorderFormFields } from "@/server/forms/reorder-form-fields";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { saveFormField } from "@/server/forms/save-form-field";
import { submitFormAnswers } from "@/server/forms/submit-form-answers";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// A response keeps the wording it answered (DOCUMENTS-4 and 5), and two people cannot save over each other (DOCUMENTS-10). Made-up answers.
let fx: Awaited<ReturnType<typeof makeResponseFixture>>;
let staff: Ctx;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  fx = await makeResponseFixture("answer-wording", [["forms", "READ"], ["forms", "CREATE"], ["forms", "UPDATE"], ["forms", "DELETE"], ["automations", "READ"]]);
  staff = fx.staff.ctx;
});
afterAll(async () => {
  await deleteTestWorkspace(db, fx.workspaceId);
});

const OLD = "Are you a politically exposed person?";
const NEW = "Are you free of any PEP links?";
let counter = 0;
// A published form of its own for each test: a PEP question with two choices, a nominee question and an ID number question.
async function makeForm() {
  const slug = "zz-wording-" + Date.now().toString(36) + counter++;
  const base = { workspaceId: fx.workspaceId };
  const form = await db.form.create({ data: { ...base, title: "ZZ UX TEST wording", slug, publicId: slug, status: "PUBLISHED", settings: {} } });
  const row = { ...base, formId: form.id };
  await db.formField.create({ data: { ...row, type: "SINGLE_CHOICE", key: "pep", label: OLD, position: 0, options: { choices: [{ value: "y", label: "Yes, I am" }, { value: "n", label: "No, I am not" }] } } });
  await db.formField.create({ data: { ...row, type: "SHORT_TEXT", key: "nominee", label: "Whose nominee are you?", position: 1, options: { mapTo: "company.name" } } });
  await db.formField.create({ data: { ...row, type: "SHORT_TEXT", key: "nric", label: "NRIC number", position: 2, options: { mapTo: "contact.idNumber" } } });
  const respondent: Ctx = { userId: null, workspaceId: fx.workspaceId, roleId: null, actor: "person", channel: "client-link", actorName: "ZZ UX TEST respondent", linkId: form.id };
  const field = async (key: string) => (await db.formField.findFirstOrThrow({ where: { formId: form.id, key } }));
  return {
    id: form.id,
    field,
    submit: async (from: { draftId?: string; submitToken?: string } = {}) => submitFormAnswers(respondent, { formId: form.id, answers: { pep: "n", nominee: "Kopi Lane Holdings", nric: "S1234567D" }, ...from }),
    draft: () => saveFormDraft(respondent, { formId: form.id, answers: { pep: "n" } }),
    // A response from before the wording was kept.
    old: () => db.formSubmission.create({ data: { ...row, answers: { pep: "n", nominee: "Mr X" }, submittedAt: new Date(Date.now() - 1000) } }),
    save: async (key: string, patch: object) => { const at = await field(key); return saveFormField(staff, { formId: form.id, fieldId: at.id, label: at.label, isRequired: at.isRequired, ...patch }); },
    read: (submissionId: string) => getSubmission(staff, { formId: form.id, submissionId }),
    remove: async (key: string) => removeFormField(staff, { formId: form.id, fieldId: (await field(key)).id }),
  };
}
// The text of the Responses sheet, as the downloaded workbook holds it.
const exported = async (formId: string) => (await JSZip.loadAsync((await exportResponses(staff, { formId, scope: "all" })).bytes)).file("xl/worksheets/sheet1.xml")!.async("string");
const choiceRow = (index: number, value: string, label: string) => ({ origin: index, originValue: value, label, defaultSelected: false, requiredSelected: false, allowTextInput: false, textInputLabel: null, tooltipText: null, bodyHtml: null, childSelectionMode: "single", children: [] });
const label = (fields: { key: string; label: string | null }[], key: string) => fields.find((field) => field.key === key)?.label;

describe("a response keeps the wording it answered", () => {
  it("on the page, in the PDF, the list, the export, an automation and the intake item, after the question is reworded", async () => {
    const form = await makeForm();
    const sent = await form.submit();
    await form.save("pep", { label: NEW });
    await form.save("nominee", { label: "Company" });

    const view = await form.read(sent.submissionId);
    expect(label(view.fields, "pep")).toBe(OLD);
    expect(view).toMatchObject({ removedFields: [], edited: { maybeEdited: false } });
    expect(view.submission).not.toHaveProperty("askedQuestions");

    const pdf = JSON.stringify(await loadResponsePdfData(staff, { formId: form.id, submissionId: sent.submissionId }));
    expect(pdf).toContain(OLD);
    expect(pdf).not.toContain(NEW);

    const row = (await listSubmissions(staff, { formId: form.id })).rows.find((entry) => entry.id === sent.submissionId)!;
    expect(row.askedAs).toEqual({ pep: OLD, nominee: "Whose nominee are you?" });
    expect(row.cells.pep).toBe("No, I am not");

    const sheet = await exported(form.id);
    expect(sheet).toContain(NEW);
    expect(sheet).toContain(OLD + " (earlier wording)");

    const texts = await readAnswerTexts(staff, sent.submissionId);
    expect(JSON.stringify(texts instanceof Map ? [...texts] : texts)).toContain("No, I am not");

    const intake = await db.proposalField.findFirstOrThrow({ where: { proposal: { sourceRef: sent.submissionId }, fieldKey: "company.name" } });
    expect(intake.label).toBe("Whose nominee are you?");
  });

  it("keeps the choice words too when only a choice was reworded", async () => {
    const form = await makeForm();
    const sent = await form.submit();
    const saved = await form.save("pep", { options: [choiceRow(0, "y", "Yes, I am"), choiceRow(1, "n", "Never")] });
    expect(saved.note).toBe("1 answer was given under the old wording. It keeps it.");
    const row = (await listSubmissions(staff, { formId: form.id })).rows.find((entry) => entry.id === sent.submissionId)!;
    expect(row.cells.pep).toBe("No, I am not");
  });

  it("shows a removed question last on the page, in the PDF and in the export, ID numbers masked", async () => {
    const form = await makeForm();
    const sent = await form.submit();
    await form.remove("nominee");
    await form.remove("nric");
    const view = await form.read(sent.submissionId);
    expect(view.fields.map((field) => field.key)).toEqual(["pep"]);
    expect(view.removedFields.map((field) => field.label)).toEqual(["Whose nominee are you?", "NRIC number"]);
    const pdf = JSON.stringify(await loadResponsePdfData(staff, { formId: form.id, submissionId: sent.submissionId }));
    expect(pdf).toContain("Questions no longer on the form");
    expect(pdf).toContain("Kopi Lane Holdings");
    const sheet = await exported(form.id);
    expect(sheet).toContain("Whose nominee are you? (no longer on the form)");
    expect(sheet).toContain("Kopi Lane Holdings");
    for (const text of [JSON.stringify(view), pdf, sheet]) {
      expect(text).toContain("S••••567D");
      expect(text).not.toContain("S1234567D");
    }
  });

  it("changes nothing on a stored response when a question is reworded or removed", async () => {
    const form = await makeForm();
    const sent = await form.submit();
    const old = await form.old();
    const rows = () => db.formSubmission.findMany({ where: { id: { in: [sent.submissionId, old.id] } }, orderBy: { id: "asc" } });
    const before = await rows();
    await form.save("pep", { label: NEW });
    await form.remove("nominee");
    expect(await rows()).toEqual(before);
  });
});

describe("a response from before the wording was kept", () => {
  it("has no note while nothing changed, one soft note after a move, and a note on the question after a rewording", async () => {
    const form = await makeForm();
    await db.formField.updateMany({ where: { formId: form.id }, data: { createdAt: new Date(Date.now() - 60_000), updatedAt: new Date(Date.now() - 60_000) } });
    const old = await form.old();
    expect((await form.read(old.id)).edited).toEqual({ edited: new Set(), maybeEdited: false });

    const ids = (await loadFormQuestions(staff, form.id)).map((field) => field.id);
    await db.formField.updateMany({ where: { formId: form.id, key: "nric" }, data: { updatedAt: new Date(Date.now() - 60_000) } });
    await form.save("pep", { label: NEW });
    const known = await form.read(old.id);
    expect(label(known.fields, "pep")).toBe(NEW);
    expect(known.edited).toEqual({ edited: new Set(["pep"]), maybeEdited: false });

    await reorderFormFields(staff, { formId: form.id, fieldIds: [...ids].reverse() });
    const moved = await form.read(old.id);
    expect([...moved.edited.edited]).toEqual(["pep"]);
    expect(moved.edited.maybeEdited).toBe(true);
  });

  it("still shows the answer to a removed question, named after its key", async () => {
    const form = await makeForm();
    const old = await form.old();
    await form.remove("nominee");
    expect((await form.read(old.id)).removedFields).toMatchObject([{ key: "nominee", label: "Nominee" }]);
  });
});

describe("rewording a question in the builder", () => {
  it("counts the answers that keep the old wording, and those that cannot", async () => {
    const form = await makeForm();
    expect((await form.save("pep", { label: "First wording" })).note).toBeNull();
    await form.submit();
    await form.submit();
    await form.old();
    expect((await form.save("pep", { label: NEW })).note).toBe("2 answers were given under the old wording. They keep it. 1 older answer has no wording stored, so it shows the new one.");
    expect((await form.save("pep", { isRequired: true })).note).toBeNull();
  });

  it("refuses the second of two people, and takes a second save from the same panel", async () => {
    const form = await makeForm();
    const opened = questionVersion(await form.field("pep"));
    await form.save("pep", { label: "Mei's wording", seenVersion: opened });
    await expect(form.save("pep", { label: "Kumar's wording", seenVersion: opened })).rejects.toThrow(/changed by someone else/);
    expect((await form.field("pep")).label).toBe("Mei's wording");
    await form.save("pep", { label: "Mei's second wording", seenVersion: questionVersion(await form.field("pep")) });
    expect((await form.field("pep")).label).toBe("Mei's second wording");
  });

  it("does not refuse a save because the question was only moved", async () => {
    const form = await makeForm();
    const opened = questionVersion(await form.field("pep"));
    const ids = (await loadFormQuestions(staff, form.id)).map((field) => field.id);
    await reorderFormFields(staff, { formId: form.id, fieldIds: [...ids].reverse() });
    await form.save("pep", { label: NEW, seenVersion: opened });
    expect((await form.field("pep")).label).toBe(NEW);
  });

  it("of two saves at the same moment, takes one", async () => {
    const form = await makeForm();
    const seenVersion = questionVersion(await form.field("pep"));
    const both = await Promise.allSettled(["One", "Two"].map((text) => form.save("pep", { label: text, seenVersion })));
    expect(both.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect((both.find((result) => result.status === "rejected") as PromiseRejectedResult).reason).toBeInstanceOf(ConflictError);
  });
});

describe("a question reworded while the person was filling in the form", () => {
  const SOFT = "Some questions may have been edited after they were answered.";
  const unsure = async (form: Awaited<ReturnType<typeof makeForm>>, submissionId: string) => (await form.read(submissionId)).edited.maybeEdited;

  it("gives a response sent from an earlier draft the soft note, on the page, in the staff PDF and in the export", async () => {
    const form = await makeForm();
    const draft = await form.draft();
    await form.save("pep", { label: NEW });
    const sent = await form.submit({ draftId: draft.draftId, submitToken: newId() });
    expect(await unsure(form, sent.submissionId)).toBe(true);
    const pdf = (audience: "staff" | "respondent") => loadResponsePdfData(staff, { formId: form.id, submissionId: sent.submissionId, audience });
    expect(JSON.stringify(await pdf("staff"))).toContain(SOFT);
    expect(JSON.stringify(await pdf("respondent"))).not.toContain(SOFT);
    const details = (await JSZip.loadAsync((await exportResponses(staff, { formId: form.id, scope: "all" })).bytes)).file("xl/worksheets/sheet2.xml")!;
    expect(await details.async("string")).toContain("1 response may stand under newer wording");
  });

  it("does the same for a page left open without a draft", async () => {
    const form = await makeForm();
    const submitToken = newId();
    await new Promise((resolve) => setTimeout(resolve, 5));
    await form.save("pep", { label: NEW });
    expect(await unsure(form, (await form.submit({ submitToken })).submissionId)).toBe(true);
  });

  it("gives no note when nothing changed since, or only a question that was not answered, and takes a token that says no time", async () => {
    const form = await makeForm();
    await new Promise((resolve) => setTimeout(resolve, 5));
    const draft = await form.draft();
    expect(await unsure(form, (await form.submit({ draftId: draft.draftId, submitToken: newId() })).submissionId)).toBe(false);
    const submitToken = newId();
    await db.formField.create({ data: { workspaceId: fx.workspaceId, formId: form.id, type: "SHORT_TEXT", key: "later", label: "Added later", position: 3 } });
    expect(await unsure(form, (await form.submit({ submitToken })).submissionId)).toBe(false);
    await form.save("pep", { label: NEW });
    expect(await unsure(form, (await form.submit({ submitToken: "zz-not-an-id" })).submissionId)).toBe(false);
  });
});

describe("the respondent's own copy of an older response", () => {
  it("has no staff note and no answer known only by its key", async () => {
    const form = await makeForm();
    const old = await form.old();
    await form.save("pep", { label: NEW });
    await form.remove("nominee");
    const pdf = async (audience: "staff" | "respondent") => JSON.stringify(await loadResponsePdfData(staff, { formId: form.id, submissionId: old.id, audience }));
    expect(await pdf("staff")).toMatch(/edited after this answer.*Mr X/);
    expect(await pdf("respondent")).not.toMatch(/edited|Mr X|no longer on the form/);
    expect(await pdf("respondent")).toContain(NEW);
  });
});
