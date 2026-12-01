import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { NotFoundError, PermissionError } from "@/lib/errors";
import { getContactMergeSummaries } from "@/server/contacts/get-contact-merge-summaries";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const READER: [string, PermissionAction][] = [["contacts", "READ"], ["companies", "READ"]];

let workspaceId: string;
let reader: ReturnType<typeof personCtx>;
let noContacts: ReturnType<typeof personCtx>;
let noCompanies: ReturnType<typeof personCtx>;
let firstId: string;
let secondId: string;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "12".repeat(32);
  const ws = await makeWorkspace("merge-summaries");
  workspaceId = ws.id;
  const roles = {
    reader: await makeRole(ws.id, READER),
    noContacts: await makeRole(ws.id, [["companies", "READ"]]),
    noCompanies: await makeRole(ws.id, [["contacts", "READ"]]),
  };
  const user = await makeUser({ name: "Arjun Nair" });
  await makeMembership(user.id, ws.id, roles.reader.id);
  reader = personCtx(user.id, ws.id, roles.reader.id);
  const other = await makeUser({ name: "Wei Ting Ong" });
  await makeMembership(other.id, ws.id, roles.noContacts.id);
  noContacts = personCtx(other.id, ws.id, roles.noContacts.id);
  const third = await makeUser({ name: "Siti Rahman" });
  await makeMembership(third.id, ws.id, roles.noCompanies.id);
  noCompanies = personCtx(third.id, ws.id, roles.noCompanies.id);

  const first = await db.contact.create({ data: { workspaceId, fullName: "Mei Ling Tan", idNumberEncrypted: "stored-encrypted-value", idNumberPrefix: "S", idNumberLast4: "567A" } });
  const second = await db.contact.create({ data: { workspaceId, fullName: "Mei Lin Tan" } });
  firstId = first.id;
  secondId = second.id;
  await db.contactDetail.createMany({
    data: [
      { workspaceId, contactId: firstId, detailType: "EMAIL", value: "mei@example.test" },
      { workspaceId, contactId: firstId, detailType: "PHONE", value: "+65 6123 4567" },
      { workspaceId, contactId: secondId, detailType: "EMAIL", value: "mei.lin@example.test" },
      { workspaceId, contactId: secondId, detailType: "EMAIL", value: "removed@example.test", deletedAt: new Date() },
    ],
  });
  const company = await db.company.create({ data: { workspaceId, uen: "201812399K", name: "Kopi Lane Holdings Pte. Ltd." } });
  await db.companyContact.create({ data: { workspaceId, companyId: company.id, contactId: firstId, relationship: "Director" } });
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
});

describe("getContactMergeSummaries", () => {
  it("returns both records side by side, in the order asked, with the ID masked and removed details left out", async () => {
    const [left, right] = await getContactMergeSummaries(reader, { contactIds: [firstId, secondId] });
    expect(left).toMatchObject({ contactId: firstId, fullName: "Mei Ling Tan", emails: ["mei@example.test"], phones: ["+65 6123 4567"], companies: ["Kopi Lane Holdings Pte. Ltd."] });
    expect(left?.idNumberMasked).toBe("S••••567A");
    expect(right?.idNumberMasked).toBeNull();
    expect(left?.createdAt).toBeInstanceOf(Date);
    // Only the mask comes back, never the stored (encrypted) value.
    expect(JSON.stringify([left, right])).not.toContain("stored-encrypted-value");
    expect(right).toMatchObject({ contactId: secondId, emails: ["mei.lin@example.test"], phones: [], companies: [] });
    const [swappedLeft] = await getContactMergeSummaries(reader, { contactIds: [secondId, firstId] });
    expect(swappedLeft?.contactId).toBe(secondId);
  });

  it("leaves company names out for a person who may not read companies", async () => {
    const [left] = await getContactMergeSummaries(noCompanies, { contactIds: [firstId, secondId] });
    expect(left?.companies).toEqual([]);
  });

  it("needs contacts:read and refuses a contact that does not exist", async () => {
    await expect(getContactMergeSummaries(noContacts, { contactIds: [firstId, secondId] })).rejects.toBeInstanceOf(PermissionError);
    await expect(getContactMergeSummaries(reader, { contactIds: [firstId, "missing-contact"] })).rejects.toBeInstanceOf(NotFoundError);
  });
});
