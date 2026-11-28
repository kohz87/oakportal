import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ValidationError } from "@/lib/errors";
import { createContact } from "@/server/contacts/create-contact";
import { updateContact } from "@/server/contacts/update-contact";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const ORIGINAL_KEY = process.env.ENCRYPTION_KEY;
beforeAll(() => {
  process.env.ENCRYPTION_KEY = "ab".repeat(32);
});
afterAll(() => {
  if (ORIGINAL_KEY === undefined) delete process.env.ENCRYPTION_KEY;
  else process.env.ENCRYPTION_KEY = ORIGINAL_KEY;
});

async function setup(label: string) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, [["contacts", "READ"], ["contacts", "CREATE"], ["contacts", "UPDATE"]]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return personCtx(user.id, ws.id, role.id);
}

describe("update-contact checks a number against the stored ID type", () => {
  it("refuses an idNumber-only update with a wrong check letter when the stored type is NRIC", async () => {
    const ctx = await setup("upd-stored-type");
    const person = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: "S1234567D" });
    await expect(updateContact(ctx, { contactId: person.id, idNumber: "S1234567A" })).rejects.toBeInstanceOf(ValidationError);
  });
  it("lets a passport number through and accepts a valid NRIC", async () => {
    const ctx = await setup("upd-stored-type-ok");
    const passport = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "PASSPORT", idNumber: "G12345678" });
    await expect(updateContact(ctx, { contactId: passport.id, idNumber: "G12345679" })).resolves.toBeDefined();
    const nric = await createContact(ctx, { fullName: "Daniel Koh", identificationType: "NRIC", idNumber: "S1234567D" });
    await expect(updateContact(ctx, { contactId: nric.id, idNumber: "S1234567D" })).resolves.toBeDefined();
  });
});
