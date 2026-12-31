import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { buildIdNumberValue } from "@/server/forms/build-id-number-value";
import { createContactFromResponse } from "@/server/contacts/from-response/create-contact-from-response";
import { listContactResponses } from "@/server/contacts/from-response/list-contact-responses";
import { loadResponseContact } from "@/server/contacts/from-response/load-response-contact";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeResponseFixture } from "./helpers/make-response-fixture";

let fx: Awaited<ReturnType<typeof makeResponseFixture>>;
let reader: Awaited<ReturnType<typeof makeResponseFixture>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  type Grants = Parameters<typeof makeResponseFixture>[1];
  fx = await makeResponseFixture("contact-from-form", [["forms", "READ"], ["forms", "UPDATE"], ["contacts", "READ"], ["contacts", "CREATE"]] as Grants);
  reader = await makeResponseFixture("contact-from-form-reader", [["forms", "READ"]] as Grants);
  await db.formField.create({ data: { workspaceId: fx.workspaceId, formId: fx.formId, type: "SHORT_TEXT", key: "nric", label: "NRIC", position: 9, options: { mapTo: "contact.idNumber" } } as never });
});

afterAll(async () => {
  await deleteTestWorkspace(db, fx.workspaceId);
  await deleteTestWorkspace(db, reader.workspaceId);
});

describe("a contact from a form submission", () => {
  it("is found by its sender or its form, made with its ID number, and linked once", async () => {
    const response = await fx.addResponse({ respondentName: "ZZ UX TEST Sender", respondentEmail: "zz-sender@example.test", answers: { nric: buildIdNumberValue("S1234567D") } });
    for (const query of ["", "test sender", "ZZ-SENDER@", "harbourline"]) expect((await listContactResponses(fx.staff.ctx, query)).map((row) => row.id), query).toContain(response.id);
    expect(await listContactResponses(fx.staff.ctx, "%")).toEqual([]);

    const found = await loadResponseContact(fx.staff.ctx, response.id);
    expect(found?.contact).toMatchObject({ fullName: "ZZ UX TEST Sender", identificationType: "NRIC", idNumberMasked: "S••••567D" });
    expect(JSON.stringify(found?.contact)).not.toContain("S1234567D");

    const input = { contactType: "INDIVIDUAL", fullName: "ZZ UX TEST Sender", identificationType: "NRIC", details: [] };
    const made = await createContactFromResponse(fx.staff.ctx, response.id, input);
    expect(made.linked).toBe(true);
    expect(await db.contact.findFirstOrThrow({ where: { id: made.id } })).toMatchObject({ idNumberLast4: "567D" });
    expect((await listContactResponses(fx.staff.ctx, "test sender"))[0]).toMatchObject({ isLinked: true, contactId: made.id });
    await expect(createContactFromResponse(fx.staff.ctx, response.id, input)).rejects.toThrow("linked to a contact by now");
  });

  it("is refused to somebody who may not add contacts", async () => {
    await expect(listContactResponses(reader.staff.ctx, "")).rejects.toBeInstanceOf(PermissionError);
  });
});
