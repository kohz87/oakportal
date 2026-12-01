import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Server messages that sit beside the field they belong to, so a form can show each one under its own input.
const mocks = vi.hoisted(() => ({ requireCtx: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: mocks.requireCtx }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error("NEXT_REDIRECT " + url);
  },
  unstable_rethrow: () => {},
}));

import { createAccountAction } from "@/app/(staff)/money/coa/actions/create-account-action";
import { createManualRateAction } from "@/app/(staff)/money/fx/actions/create-manual-rate-action";
import { assignServiceAction } from "@/app/(staff)/services/actions/assign-service-action";
import { addShareholderAction } from "@/app/(staff)/companies/[id]/actions/add-shareholder-action";
import { createAgreementAction } from "@/app/(staff)/companies/[id]/actions/create-agreement-action";
import { logCommunicationAction } from "@/app/(staff)/communication/actions/log-communication-action";
import { createContactAction } from "@/app/(staff)/contacts/actions/create-contact-action";
import { addContactDetailAction } from "@/app/(staff)/contacts/actions/add-contact-detail-action";
import { saveStageAction } from "@/app/(staff)/pipelines/actions/save-stage-action";

const workspaces: string[] = [];
const none = null;

// The wrong fields of a failed result, sorted; fails the test when the result is not a failure.
function failedKeys(result: { ok?: boolean; fieldErrors?: Record<string, string[]> } | null | undefined): string[] {
  expect(result?.ok).toBe(false);
  return Object.keys(result?.fieldErrors ?? {}).sort();
}

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

beforeAll(async () => {
  const ws = await makeWorkspace("form-field-errors");
  workspaces.push(ws.id);
  const role = await makeRole(ws.id, [["coa", "READ"], ["coa", "CREATE"], ["fx", "READ"], ["fx", "CREATE"], ["services", "READ"], ["services", "CREATE"], ["companies", "READ"], ["companies", "CREATE"], ["contacts", "READ"], ["contacts", "CREATE"], ["contacts", "UPDATE"], ["communication", "CREATE"], ["pipelines", "UPDATE"], ["billing", "CREATE"]]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  mocks.requireCtx.mockResolvedValue(personCtx(user.id, ws.id, role.id));
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await db.$disconnect();
});

describe("field messages from the server", () => {
  it("a taken account code is reported on the Code field", async () => {
    const fields = { code: "9100", name: "Courier costs", accountType: "EXPENSE", isHeader: "no", isTaxApplicable: "yes", sortOrder: "0" };
    expect(await createAccountAction(none, form(fields))).toMatchObject({ ok: true });
    const again = await createAccountAction(none, form(fields));
    expect(again).toMatchObject({ ok: false });
    expect(again.ok === false && again.fieldErrors.code?.[0]).toMatch(/already uses this code/);
  });

  it("a badly formed account code is reported on the Code field, with the name's own error beside it", async () => {
    const result = await createAccountAction(none, form({ code: "ZZ<&>", name: "", accountType: "ASSET" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.fieldErrors).sort()).toEqual(["code", "name"]);
  });

  it("letters in a rate give a message on the rate field, not a generic failure", async () => {
    const result = await createManualRateAction(none, form({ sourceCurrency: "ZZX", rate: "abc", rateDate: "2026-11-20" }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.fieldErrors.rate?.[0]).toMatch(/number/);
      expect(result.error).not.toMatch(/Something went wrong/);
    }
  });

  it("a rate of zero and a bad currency are both reported at once", async () => {
    const result = await createManualRateAction(none, form({ sourceCurrency: "ZZ", rate: "0", rateDate: "2026-11-20" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.fieldErrors).sort()).toEqual(["rate", "sourceCurrency"]);
  });

  it("a service with a missing client and date and a text year reports every field together", async () => {
    const result = await assignServiceAction(none, form({ companyId: "", serviceVariantId: "x", startDate: "", engagementStartYearOfAssessment: "abcd" }));
    expect(result?.ok).toBe(false);
    if (result && !result.ok) {
      expect(Object.keys(result.fieldErrors).sort()).toEqual(["companyId", "engagementStartYearOfAssessment", "startDate"]);
      expect(result.fieldErrors.engagementStartYearOfAssessment).toEqual(["Enter a four-digit year, such as 2027."]);
    }
  });
});

describe("every wrong field comes back together, under the name the form uses", () => {
  it("add shareholder: a blank name, blank shares and a percentage over 100", async () => {
    const result = await addShareholderAction(none, form({ companyId: "c1", name: "", numberOfShares: "", percentageHeld: "150" }));
    expect(failedKeys(result)).toEqual(["name", "numberOfShares", "percentageHeld"]);
    expect(result.ok === false && result.fieldErrors.percentageHeld).toEqual(["Enter a percentage from 0 to 100."]);
  });

  it("add contact: a blank name with a wrong email and phone, in one go", async () => {
    const result = await createContactAction(none, form({ contactType: "INDIVIDUAL", fullName: "", email: "nope", phone: "abc" }));
    expect(failedKeys(result)).toEqual(["email", "fullName", "phone"]);
  });

  it("add contact detail: a wrong email is reported on the value", async () => {
    const result = await addContactDetailAction(none, form({ contactId: "c1", detailType: "EMAIL", value: "nope", label: "Work" }));
    expect(failedKeys(result)).toEqual(["value"]);
  });

  it("log a call: an empty form reports company and notes", async () => {
    const result = await logCommunicationAction({}, form({ companyId: "", channel: "CALL", direction: "OUTBOUND", body: "" }));
    expect(failedKeys(result)).toEqual(["body", "companyId"]);
  });

  it("stage: a blank name and a bad time limit come back together, plainly named, with one message each", async () => {
    const result = await saveStageAction(none, form({ versionId: "v1", name: "", actionType: "MANUAL", limitDays: "-3" }));
    expect(failedKeys(result)).toEqual(["limitDays", "name"]);
    if (!result.ok) expect(result.fieldErrors.limitDays).toEqual(["Use a whole number of days from 1 to 365, or leave it blank."]);
  });

  it("new agreement: a blank date and no term name the agreement date and term once, not once per service row", async () => {
    const result = await createAgreementAction(none, form({ companyId: "c1", templateId: "t1", agreementDate: "", termMonths: "", serviceVariantIds: "v1" }));
    const keys = failedKeys(result);
    expect(keys).toContain("agreementDate");
    expect(keys).toContain("termMonths");
    expect(keys.filter((key) => key.startsWith("items."))).toEqual([]);
    if (!result.ok) expect(result.fieldErrors.agreementDate).toHaveLength(1);
  });
});
