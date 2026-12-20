import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { publishForm } from "@/server/forms/publish-form";
import { saveFormDraft } from "@/server/forms/save-form-draft";
import { submitFormAnswers } from "@/server/forms/submit-form-answers";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// Made-up form "ZZ UX TEST rules": one question per rule, checked on submit and on a draft save.
let workspaceId: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let formId: string;
const keys: Record<string, string> = {};

const GRANTS: [string, PermissionAction][] = [
  ["forms", "READ"],
  ["forms", "CREATE"],
  ["forms", "UPDATE"],
];

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ef".repeat(32);
  staff = await makeVaultUser("forms-rules-submit", GRANTS);
  workspaceId = staff.workspaceId;
  const form = await createForm(staff.ctx, { title: "ZZ UX TEST rules" });
  formId = form.id;
  // Each question is added, then given its input type and rules as the builder would store them (Oakcloud key names).
  const questions: [string, string, string | null, Record<string, unknown>][] = [
    ["text", "SHORT_TEXT", null, { minLength: 5, maxLength: 10, startsWith: "AB" }],
    ["email", "SHORT_TEXT", "email", {}],
    ["phone", "SHORT_TEXT", "phone", { splitPhoneCountryCode: true }],
    ["number", "SHORT_TEXT", "number", { min: 1, max: 10 }],
    ["visit", "SHORT_TEXT", "date", { minDate: "today" }],
    ["return", "SHORT_TEXT", "date", { minDateFieldKey: "visit", minDateOffsetMonths: 1, minDateOffsetDays: 2 }],
    ["slot", "SHORT_TEXT", "time_timezone", {}],
    ["contact", "SHORT_TEXT", null, {}],
  ];
  for (const [name, type, inputType, validation] of questions) {
    // A typeless question labelled as an email is checked as one (the label is the only clue).
    const label = name === "contact" ? "Contact email" : name;
    const field = await addFormField(staff.ctx, { formId, type, label, isRequired: false });
    keys[name] = field.key;
    await db.formField.update({ where: { id: field.id }, data: { inputType, validation: validation as object } });
  }
  await publishForm(staff.ctx, formId);
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

// The respondent who fills in a published form through its link (the form id is the link here, as in forms-submit).
const respondent = (): Ctx => ({ userId: null, workspaceId, roleId: null, actor: "person", channel: "client-link", actorName: "ZZ respondent", linkId: formId });

// The plain message a refused answer gets, by question name.
async function refusal(answers: Record<string, unknown>): Promise<Record<string, string[]>> {
  const error = await submitFormAnswers(respondent(), { formId, answers }).then(
    () => null,
    (err: unknown) => err,
  );
  expect(error).toBeInstanceOf(ValidationError);
  return (error as ValidationError).fieldErrors;
}

describe("form rules on submit", () => {
  it("refuses each rule with its plain message", async () => {
    expect((await refusal({ [keys.text!]: "abcdefghijklm" }))[keys.text!]).toEqual(["Use at most 10 characters."]);
    expect((await refusal({ [keys.text!]: "XY" }))[keys.text!]).toEqual(["Use at least 5 characters."]);
    expect((await refusal({ [keys.email!]: "x" }))[keys.email!]).toEqual(["Enter a valid email address."]);
    expect((await refusal({ [keys.phone!]: "12345" }))[keys.phone!]).toEqual(["Enter a phone number with 6 to 15 digits."]);
    expect((await refusal({ [keys.number!]: "11" }))[keys.number!]).toEqual(["Enter a number of at most 10."]);
    expect((await refusal({ [keys.slot!]: "24:00 UTC" }))[keys.slot!]).toEqual(["Enter a time, for example 2:30 pm."]);
  });

  it("stores a valid set with the phone joined and the time kept with its zone", async () => {
    const result = await submitFormAnswers(respondent(), {
      formId,
      answers: {
        [keys.text!]: "ABCDEF",
        [keys.email!]: "ana@example.test",
        [keys.phone!]: "+65 91234567",
        [keys.number!]: "7",
        [keys.slot!]: "14:30 Asia/Tokyo",
      },
    });
    const row = await db.formSubmission.findUniqueOrThrow({ where: { id: result.submissionId } });
    const stored = JSON.stringify(row);
    expect(stored).toContain("+65 91234567");
    expect(stored).toContain("Asia/Tokyo");
  });

  it("lets a draft save an unfinished minimum but refuses a maximum break", async () => {
    await expect(saveFormDraft(respondent(), { formId, answers: { [keys.text!]: "AB" } })).resolves.toBeDefined();
    await expect(saveFormDraft(respondent(), { formId, answers: { [keys.text!]: "ABCDEFGHIJKLMNOP" } })).rejects.toThrow(ValidationError);
  });

  it("checks a typeless question labelled as an email", async () => {
    expect((await refusal({ [keys.contact!]: "x" }))[keys.contact!]).toEqual(["Enter a valid email address."]);
  });
});
