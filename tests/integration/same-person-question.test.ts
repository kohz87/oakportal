// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { getCompany } from "@/server/companies/get-company";
import { idNumberFields } from "@/server/companies/id-number-fields";
import { joinSamePerson } from "@/server/companies/same-person/join-same-person";
import { loadSamePerson } from "@/server/companies/same-person/load-same-person";
import { undoSamePerson } from "@/server/companies/same-person/undo-same-person";
import { loadSignPeople } from "@/server/generation/signing/load-sign-people";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeGenerateFixture } from "./helpers/make-generate-fixture";
import { makeMembership } from "./helpers/make-membership";
import { makeRecordContact } from "./helpers/make-record-contact";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";

const NAME = "ZZ UX TEST Mei Tan";
let t: Awaited<ReturnType<typeof makeGenerateFixture>>;
let editor: Ctx;
let companyId = "";
let base = { workspaceId: "", companyId: "" };
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  t = await makeGenerateFixture("same-person");
  companyId = t.companies[0]!.id;
  base = { workspaceId: t.ws.id, companyId };
  editor = await withRights([["companies", "READ"], ["companies", "UPDATE"], ["contacts", "CREATE"], ["contacts", "READ"]]);
}, 60_000);
beforeEach(async () => {
  await db.companyOfficer.deleteMany({ where: { companyId } });
  await db.companyShareholder.deleteMany({ where: { companyId } });
});
afterAll(async () => deleteTestWorkspace(db, t.ws.id));

// Somebody who may do just this.
async function withRights(rights: Parameters<typeof makeRole>[1]) {
  const [user, role] = [await makeUser(), await makeRole(t.ws.id, rights)];
  await makeMembership(user.id, t.ws.id, role.id);
  return { ...personCtx(user.id, t.ws.id, role.id), actorName: user.name };
}

type More = Partial<{ contactId: string; nationality: string; number: string; shareholderType: "CORPORATE" }>;
const director = ({ number, ...more }: Omit<More, "shareholderType"> = {}) => db.companyOfficer.create({ data: { ...base, role: "DIRECTOR", name: NAME, identificationType: number ? "NRIC" : null, ...idNumberFields(number), ...more } });
const holder = ({ number, ...more }: More = {}) => db.companyShareholder.create({ data: { ...base, name: NAME.toUpperCase(), shareholderType: "INDIVIDUAL", numberOfShares: 10, ...idNumberFields(number), ...more } });
const contactsOf = async () => [...(await db.companyOfficer.findMany({ where: { companyId } })), ...(await db.companyShareholder.findMany({ where: { companyId } }))].map(({ contactId }) => contactId);
const asked = async (ctx: Ctx = editor) => (await loadSamePerson(ctx, { companyId })).questions;
const join = async (ctx: Ctx = editor) => joinSamePerson(ctx, { companyId, keys: (await asked())[0]!.keys });

describe("one name twice on a company's record", () => {
  it("is asked, said once, holds for every list and paper, and can be undone", async () => {
    const contact = await makeRecordContact(t.ws.id, { name: NAME });
    const [post, holding] = [await director({ contactId: contact.id }), await holder()];
    expect((await asked()).map(({ text, mergeOnly }) => [text, mergeOnly])).toEqual([[NAME + " is here twice: Director, and Shareholder recorded by name only.", false]]);
    const { joinId } = await join();
    expect(await contactsOf()).toEqual([contact.id, contact.id]);
    expect(await loadSamePerson(editor, { companyId })).toMatchObject({ questions: [], joined: [{ joinId, name: NAME }] });
    const company = await getCompany(editor, { companyId });
    expect(new Set([...company.officers, ...company.shareholders].map(({ personKey }) => personKey)).size).toBe(1);
    expect(await loadSignPeople(editor, companyId, [{ key: "officer:" + post.id, name: NAME }, { key: "shareholder:" + holding.id, name: NAME }])).toHaveLength(1);
    const history = () => db.auditLog.findMany({ where: { resource: "companies", resourceId: companyId, action: { startsWith: "COMPANY_PERSON_" } }, orderBy: { at: "asc" }, select: { action: true, actorId: true } });
    expect(await history()).toEqual([{ action: "COMPANY_PERSON_JOINED", actorId: editor.userId }]);
    await undoSamePerson(editor, { companyId, joinId });
    expect(await contactsOf()).toEqual([contact.id, null]);
    expect((await history()).map(({ action }) => action)).toEqual(["COMPANY_PERSON_JOINED", "COMPANY_PERSON_PARTED"]);
    expect(await loadSamePerson(editor, { companyId })).toMatchObject({ questions: [{ name: NAME }], joined: [] });
    await expect(undoSamePerson(editor, { companyId, joinId })).rejects.toThrow("nothing to undo");
    expect(await db.contact.count({ where: { id: contact.id } })).toBe(1);
  });

  it("without a contact, one is made from what the two hold, and goes again with Undo unless it is in use", async () => {
    await director({ number: "s1234567-d", nationality: "Singaporean" });
    await holder();
    const { joinId, contactId } = await join();
    expect(await contactsOf()).toEqual([contactId, contactId]);
    expect(await db.contact.findUnique({ where: { id: contactId } })).toMatchObject({ fullName: NAME, contactType: "INDIVIDUAL", identificationType: "NRIC", idNumberLast4: "567D", nationality: "Singapore" });
    await undoSamePerson(editor, { companyId, joinId });
    expect(await contactsOf()).toEqual([null, null]);
    expect(await db.contact.count({ where: { id: contactId } })).toBe(0);
    const again = await join();
    await db.contactDetail.create({ data: { workspaceId: t.ws.id, contactId: again.contactId, detailType: "EMAIL", value: "zz.mei@example.com" } });
    await undoSamePerson(editor, { companyId, joinId: again.joinId });
    expect(await db.contact.count({ where: { id: again.contactId } })).toBe(1);
    // The contact that is there with their number and name is used the next time.
    expect((await join()).contactId).toBe(again.contactId);
  });

  it("a full stop after a number is asked, and the contact gets the number that shows one", async () => {
    const post = await director({ number: "S7654321F" });
    await holder({ number: "S7654321F." });
    const { contactId } = await join();
    // Taken over as it is stored, the encrypted text too: nothing was decrypted.
    const { idNumberEncrypted, idNumberPrefix, idNumberLast4, idNumberHash } = post;
    expect(await db.contact.findUnique({ where: { id: contactId } })).toMatchObject({ idNumberEncrypted, idNumberPrefix, idNumberLast4, idNumberHash });
  });

  it("pressed twice at once it makes one contact", async () => {
    await director();
    await holder();
    const before = await db.contact.count({ where: { workspaceId: t.ws.id } });
    const [question] = await asked();
    const results = await Promise.allSettled(Array.from({ length: 8 }, () => joinSamePerson(editor, { companyId, keys: question!.keys })));
    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
    expect(await db.contact.count({ where: { workspaceId: t.ws.id } })).toBe(before + 1);
  });

  it.each([
    ["numbers", { number: "S1234567D" }, { number: "S7654321F" }, "ID numbers differ"],
    ["nationalities", { nationality: "Singaporean" }, { nationality: "Malaysia" }, "nationalities differ"],
    ["kinds", { number: "S1234567D" }, { shareholderType: "CORPORATE" as const }, "recorded as a company"],
  ])("other %s: not asked, and refused", async (_, one, two, says) => {
    const [post, holding] = [await director(one), await holder(two)];
    expect(await asked()).toEqual([]);
    await expect(joinSamePerson(editor, { companyId, keys: ["officer:" + post.id, "shareholder:" + holding.id] })).rejects.toThrow(says);
    expect(await contactsOf()).toEqual([null, null]);
  });

  it("two contacts are merged in Contacts, not here", async () => {
    const [one, two] = [await makeRecordContact(t.ws.id, { name: NAME }), await makeRecordContact(t.ws.id, { name: NAME })];
    await director({ contactId: one.id });
    await holder({ contactId: two.id });
    expect((await asked()).map(({ mergeOnly }) => mergeOnly)).toEqual([true]);
    await expect(join()).rejects.toThrow("Merge the two contacts");
  });

  it.each(["-", "N/A", "TBC"])("“%s” typed as a number is stored as none", (typed) => {
    expect(idNumberFields(typed)).toEqual(idNumberFields(null));
  });

  it("needs the right to edit the company, and to add a contact where one is made", async () => {
    await director();
    await holder();
    const reader = await withRights([["companies", "READ"]]);
    expect(await loadSamePerson(reader, { companyId })).toMatchObject({ questions: [{ name: NAME }], mayJoin: false });
    await expect(join(reader)).rejects.toThrow("permission");
    await expect(join(await withRights([["companies", "READ"], ["companies", "UPDATE"]]))).rejects.toThrow("may add contacts");
    expect(await loadSamePerson(await withRights([["contacts", "READ"]]), { companyId })).toMatchObject({ questions: [], joined: [] });
    expect(await contactsOf()).toEqual([null, null]);
  });
});
