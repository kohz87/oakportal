import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { contactNameOfResponse } from "@/server/automations/actions/records/contact-name-of-response";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { saveFormSettings } from "@/server/forms/save-form-settings";
import { submitFormAnswers } from "@/server/forms/submit-form-answers";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResponseFixture } from "./helpers/make-response-fixture";

// Made-up data only (ZZ UX TEST). Staff choose the questions that name each response.
const workspaces: string[] = [];
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

// The shared form plus a second name question.
async function setup(label: string) {
  const fx = await makeResponseFixture(label);
  workspaces.push(fx.workspaceId);
  await db.formField.create({ data: { workspaceId: fx.workspaceId, formId: fx.formId, type: "SHORT_TEXT", key: "surname", label: "Family name", position: 4 } });
  const respondent: Ctx = { userId: null, workspaceId: fx.workspaceId, roleId: null, actor: "person", channel: "client-link", actorName: "ZZ UX TEST respondent", linkId: fx.formId };
  const choose = (keys: string[]) => saveFormSettings(fx.staff.ctx, { formId: fx.formId, patch: { respondent: { nameFieldKeys: keys } } });
  const nameOf = async (id: string) => (await db.formSubmission.findUniqueOrThrow({ where: { id } })).respondentName;
  return { ...fx, respondent, choose, nameOf };
}

describe("the chosen name questions", () => {
  it("name a submitted response, ahead of the mapped company name", async () => {
    const fx = await setup("nf15-submit");
    await fx.choose(["surname", "name"]);
    const { submissionId } = await submitFormAnswers(fx.respondent, { formId: fx.formId, answers: { name: "ZZ UX TEST", surname: "Tan", company: "ZZ UX TEST Co" } });
    expect(await fx.nameOf(submissionId)).toBe("ZZ UX TEST Tan");
  });

  it("sets a company apart with a dot, and takes back a name stored the old all-dot way", async () => {
    const fx = await setup("nf15-join");
    // The company question comes after the two name questions.
    await db.formField.update({ where: { formId_key: { formId: fx.formId, key: "company" } }, data: { position: 9 } });
    const response = await fx.addResponse({ answers: { name: "ZZ UX TEST", surname: "Walker", company: "ZZ UX TEST Co" }, respondentName: null });
    await fx.choose(["name", "surname", "company"]);
    expect(await fx.nameOf(response.id)).toBe("ZZ UX TEST Walker · ZZ UX TEST Co");
    // A name stored before names joined with a space. The new choice gives no name, so it goes.
    const old = await fx.addResponse({ answers: { name: "ZZ UX TEST", surname: "Walker" }, respondentName: null });
    await fx.choose(["name", "surname"]);
    await db.formSubmission.update({ where: { id: old.id }, data: { respondentName: "ZZ UX TEST · Walker" } });
    await fx.choose(["company"]);
    expect(await fx.nameOf(old.id)).toBeNull();
  });

  it("name a draft from answers given on two pages, and drop an answer that is cleared", async () => {
    const fx = await setup("nf15-draft");
    await fx.choose(["name", "surname"]);
    const first = await saveFormDraft(fx.respondent, { formId: fx.formId, answers: { name: "ZZ UX TEST" }, recovery: true, onlyKeys: ["name"] });
    const nameOf = async () => (await db.formDraft.findUniqueOrThrow({ where: { id: first.draftId } })).respondentName;
    await saveFormDraft(fx.respondent, { formId: fx.formId, draftToken: first.token, answers: { surname: "Tan" }, recovery: true, onlyKeys: ["surname"] });
    expect(await nameOf()).toBe("ZZ UX TEST Tan");
    await saveFormDraft(fx.respondent, { formId: fx.formId, draftToken: first.token, answers: { surname: "" }, recovery: true, onlyKeys: ["surname"] });
    expect(await nameOf()).toBe("ZZ UX TEST");
    await saveFormDraft(fx.respondent, { formId: fx.formId, draftToken: first.token, answers: { name: "" }, recovery: true, onlyKeys: ["name"] });
    expect(await nameOf()).toBeNull();
  });

  it("rename what was already received, and clearing the choice goes back to the mapped name", async () => {
    const fx = await setup("nf15-rename");
    const mapped = await fx.addResponse({ answers: { name: "ZZ UX TEST Mei", company: "ZZ UX TEST Co" }, respondentName: null });
    const unmapped = await fx.addResponse({ answers: { name: "ZZ UX TEST Lim" }, respondentName: null });

    await fx.choose(["name"]);
    expect([await fx.nameOf(mapped.id), await fx.nameOf(unmapped.id)]).toEqual(["ZZ UX TEST Mei", "ZZ UX TEST Lim"]);

    await fx.choose([]);
    expect([await fx.nameOf(mapped.id), await fx.nameOf(unmapped.id)]).toEqual(["ZZ UX TEST Co", null]);
  });

  it("takes back a name it gave when its question is unticked, and leaves a name from elsewhere", async () => {
    const fx = await setup("nf15-untick");
    const own = await fx.addResponse({ answers: { name: "ZZ UX TEST Alternate" }, respondentName: null });
    const imported = await fx.addResponse({ answers: { email: "zz@example.test" }, respondentName: "ZZ UX TEST Imported name" });
    const draft = await db.formDraft.create({
      data: { workspaceId: fx.workspaceId, formId: fx.formId, draftTokenHash: "h-" + fx.formId, draftTokenEncrypted: "x", answers: { name: "ZZ UX TEST Draft" }, expiresAt: new Date(Date.now() + 86_400_000) },
    });
    const names = async () => [await fx.nameOf(own.id), await fx.nameOf(imported.id), (await db.formDraft.findUniqueOrThrow({ where: { id: draft.id } })).respondentName];

    await fx.choose(["name"]);
    expect(await names()).toEqual(["ZZ UX TEST Alternate", "ZZ UX TEST Imported name", "ZZ UX TEST Draft"]);
    // The newly chosen question is blank on every row.
    await fx.choose(["surname"]);
    expect(await names()).toEqual([null, "ZZ UX TEST Imported name", null]);

    await fx.choose(["name"]);
    await fx.choose([]);
    expect(await names()).toEqual([null, "ZZ UX TEST Imported name", null]);
    const stored = await db.form.findUniqueOrThrow({ where: { id: fx.formId } });
    expect(stored.settings).toEqual({ respondent: { nameFieldKeys: [] } });
  });

  it("corrects a stored name when the same choice is saved again", async () => {
    const fx = await setup("nf15-again");
    const response = await fx.addResponse({ answers: { name: "ZZ UX TEST Mei" }, respondentName: null });
    await fx.choose(["name"]);
    await db.formSubmission.update({ where: { id: response.id }, data: { respondentName: "ZZ UX TEST wrong" } });
    await fx.choose(["name"]);
    expect(await fx.nameOf(response.id)).toBe("ZZ UX TEST Mei");
  });

  it("read a shared list's labels when renaming, as a submit does", async () => {
    const fx = await setup("nf15-list");
    const list = await db.formOptionPreset.create({
      data: { workspaceId: fx.workspaceId, name: "ZZ UX TEST list", normalizedKey: "zz-ux-test-list", options: [{ value: "v1", label: "ZZ UX TEST Harbour" }], optionCount: 1 },
    });
    await db.formField.create({ data: { workspaceId: fx.workspaceId, formId: fx.formId, type: "DROPDOWN", key: "branch", label: "Branch", position: 5, optionPresetId: list.id } });
    await fx.choose(["branch"]);
    const { submissionId } = await submitFormAnswers(fx.respondent, { formId: fx.formId, answers: { branch: "v1" } });
    expect(await fx.nameOf(submissionId)).toBe("ZZ UX TEST Harbour");
    await fx.choose(["branch"]);
    expect(await fx.nameOf(submissionId)).toBe("ZZ UX TEST Harbour");
  });

  it("never offer a chosen company name as a new contact, also after the choice is cleared", async () => {
    const fx = await setup("nf15-contact");
    const input = { formId: fx.formId, respondentName: "ZZ UX TEST Chosen Co", answers: { name: "ZZ UX TEST Chosen Co" } };
    await fx.choose(["name"]);
    expect(await contactNameOfResponse(fx.staff.ctx, input)).toBe("");
    await fx.choose([]);
    expect(await contactNameOfResponse(fx.staff.ctx, input)).toBe("");

    await db.formField.updateMany({ where: { formId: fx.formId, key: "surname" }, data: { options: { mapTo: "contact.fullName" } } });
    expect(await contactNameOfResponse(fx.staff.ctx, { ...input, answers: { surname: "ZZ UX TEST Person" } })).toBe("ZZ UX TEST Person");
  });
});
