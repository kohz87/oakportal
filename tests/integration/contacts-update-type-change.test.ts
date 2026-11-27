import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { createContact } from "@/server/contacts/create-contact";
import { updateContact } from "@/server/contacts/update-contact";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const ORIGINAL_KEY = process.env.ENCRYPTION_KEY;

async function setup(label: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, [["contacts", "READ"], ["contacts", "CREATE"], ["contacts", "UPDATE"]]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return personCtx(user.id, ws.id, role.id);
}

beforeAll(() => {
  process.env.ENCRYPTION_KEY = "ab".repeat(32);
});

afterAll(() => {
  if (ORIGINAL_KEY === undefined) delete process.env.ENCRYPTION_KEY;
  else process.env.ENCRYPTION_KEY = ORIGINAL_KEY;
});

describe("changing a contact's type in update-contact", () => {
  it("clears the saved NRIC instead of relabelling it as a UEN", async () => {
    const ctx = await setup("contacts-type-change");
    const person = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: "S1234567D", nationality: "Singaporean" });
    const result = await updateContact(ctx, { contactId: person.id, contactType: "CORPORATE", fullName: "Harbourline Logistics Pte Ltd", identificationType: "UEN" });
    expect(result.idNumberMasked).toBeNull();
    const row = await db.contact.findUniqueOrThrow({ where: { id: person.id } });
    expect(row.contactType).toBe("CORPORATE");
    expect(row.identificationType).toBe("UEN");
    expect([row.idNumberEncrypted, row.idNumberPrefix, row.idNumberLast4, row.idNumberHash]).toEqual([null, null, null, null]);
  });

  it("keeps a number typed with the change, under the new type", async () => {
    const ctx = await setup("contacts-type-change-new");
    const person = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: "S1234567D" });
    await updateContact(ctx, { contactId: person.id, contactType: "CORPORATE", identificationType: "UEN", idNumber: "201912345K" });
    const row = await db.contact.findUniqueOrThrow({ where: { id: person.id } });
    expect(row.identificationType).toBe("UEN");
    expect(row.idNumberLast4).toBe("345K");
  });

  it("leaves the saved number alone when the type does not change", async () => {
    const ctx = await setup("contacts-type-same");
    const person = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: "S1234567D" });
    await updateContact(ctx, { contactId: person.id, contactType: "INDIVIDUAL", fullName: "Mei Ling Tan", identificationType: "NRIC" });
    const row = await db.contact.findUniqueOrThrow({ where: { id: person.id } });
    expect(row.idNumberLast4).toBe("567D");
    expect(row.identificationType).toBe("NRIC");
  });
});
