import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { saveSignerContactAction } from "@/app/(staff)/documents/esigning/new/actions/save-signer-contact-action";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { idNumberFields } from "@/server/companies/id-number-fields";
import { createContact } from "@/server/contacts/create-contact";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const mocks = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => mocks.ctx }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

type Staff = Awaited<ReturnType<typeof makeVaultUser>>;
const made: Staff[] = [];
let staff: Staff;
let other: Staff;

function run(ctx: Ctx, input: unknown) {
  mocks.ctx = ctx;
  return saveSignerContactAction(input);
}

// The contact id of a saved result. Fails the test when the result is not a save.
async function savedId(result: Promise<Awaited<ReturnType<typeof run>>>): Promise<string> {
  const value = await result;
  if (!value.ok || value.outcome.kind !== "saved") throw new Error("The signer was not saved to Contacts.");
  return value.outcome.contactId;
}

async function makeStaff(label: string, grants: [string, "CREATE" | "READ" | "UPDATE"][]): Promise<Staff> {
  const s = await makeVaultUser(label, grants);
  made.push(s);
  return s;
}

async function makeOfficer(s: Staff, name: string, extra: { identificationType?: "UEN"; isCurrent?: boolean; contactId?: string } = {}) {
  return db.companyOfficer.create({ data: { workspaceId: s.workspaceId, companyId: s.company.id, role: "DIRECTOR", name, ...extra } });
}

async function makeContact(s: Staff, fullName: string, email: string): Promise<string> {
  const created = await createContact(s.ctx, { contactType: "INDIVIDUAL", fullName, details: [{ detailType: "EMAIL", value: email, isPrimary: true }] });
  return created.id;
}

const contactCount = (workspaceId: string) => db.contact.count({ where: { workspaceId } });
const auditCount = (workspaceId: string) => db.auditLog.count({ where: { workspaceId } });
const contactNamed = (workspaceId: string, fullName: string) => db.contact.count({ where: { workspaceId, fullName } });

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeStaff("signer-contact", [
    ["contacts", "CREATE"],
    ["contacts", "READ"],
    ["companies", "UPDATE"],
  ]);
  other = await makeStaff("signer-contact-other", [
    ["contacts", "CREATE"],
    ["contacts", "READ"],
    ["companies", "UPDATE"],
  ]);
});

afterAll(async () => {
  for (const s of made) await deleteTestWorkspace(db, s.workspaceId);
});

describe("saveSignerContactAction: an officer with no contact", () => {
  it("creates an individual contact with the officer's name and email, links the officer, and audits both", async () => {
    const officer = await makeOfficer(staff, "Ravi Kumar");
    const before = await contactCount(staff.workspaceId);
    const contactId = await savedId(run(staff.ctx, { officerId: officer.id, email: "ravi.kumar@kopi.example" }));
    expect(await contactCount(staff.workspaceId)).toBe(before + 1);
    const contact = await db.contact.findUniqueOrThrow({ where: { id: contactId } });
    expect(contact).toMatchObject({ workspaceId: staff.workspaceId, contactType: "INDIVIDUAL", fullName: "Ravi Kumar" });
    const details = await db.contactDetail.findMany({ where: { contactId, detailType: "EMAIL" }, select: { value: true, isPrimary: true } });
    expect(details).toEqual([{ value: "ravi.kumar@kopi.example", isPrimary: true }]);
    expect((await db.companyOfficer.findUniqueOrThrow({ where: { id: officer.id } })).contactId).toBe(contactId);
    const created = await db.auditLog.findFirst({ where: { workspaceId: staff.workspaceId, action: "CONTACT_CREATED", resourceId: contactId } });
    const linked = await db.auditLog.findFirst({ where: { workspaceId: staff.workspaceId, action: "CONTACT_LINKED", resourceId: contactId } });
    const officerAudit = await db.auditLog.findFirst({
      where: { workspaceId: staff.workspaceId, action: "COMPANY_OFFICER_UPDATED", resource: "companies", resourceId: staff.company.id, summary: "Linked officer Ravi Kumar to a contact" },
    });
    expect(created).not.toBeNull();
    expect(linked).not.toBeNull();
    expect(officerAudit).not.toBeNull();
  });

  it("gives a new contact the name typed for the officer, not the register's spelling", async () => {
    const officer = await makeOfficer(staff, "ZZ UX TEST REGISTER SPELLING");
    const contactId = await savedId(run(staff.ctx, { officerId: officer.id, name: "ZZ UX TEST Edited Spelling", email: "edited.spelling@example.com" }));
    expect((await db.contact.findUniqueOrThrow({ where: { id: contactId } })).fullName).toBe("ZZ UX TEST Edited Spelling");
  });

  it("counts the typed name as a match for the contact that holds the email", async () => {
    const contactId = await makeContact(staff, "ZZ UX TEST Married Name", "married.name@example.com");
    const officer = await makeOfficer(staff, "ZZ UX TEST Maiden Name");
    expect(await savedId(run(staff.ctx, { officerId: officer.id, name: "ZZ UX TEST Married Name", email: "married.name@example.com" }))).toBe(contactId);
  });

  it("refuses a company officer and writes nothing", async () => {
    const officer = await makeOfficer(staff, "Kopi Services", { identificationType: "UEN" });
    const audit = await makeOfficer(staff, "Kopi Audit LLP");
    const before = await contactCount(staff.workspaceId);
    const a = await run(staff.ctx, { officerId: officer.id, email: "services@kopi.example" });
    const b = await run(staff.ctx, { officerId: audit.id, email: "audit@kopi.example" });
    expect(a.ok).toBe(false);
    expect(b.ok).toBe(false);
    expect(await contactCount(staff.workspaceId)).toBe(before);
    expect((await db.companyOfficer.findUniqueOrThrow({ where: { id: officer.id } })).contactId).toBeNull();
  });

  it("refuses an officer who is no longer current and writes nothing", async () => {
    const officer = await makeOfficer(staff, "Lim Ah Beng", { isCurrent: false });
    const before = await contactCount(staff.workspaceId);
    const result = await run(staff.ctx, { officerId: officer.id, email: "ah.beng@kopi.example" });
    expect(result.ok).toBe(false);
    expect(await contactCount(staff.workspaceId)).toBe(before);
  });

  it("reuses the officer's existing contact and links it when the email is already held under the same name", async () => {
    const contactId = await makeContact(staff, "Ann Reuse", "ann.reuse@kopi.example");
    const officer = await makeOfficer(staff, "Ann Reuse");
    const before = await contactCount(staff.workspaceId);
    expect(await savedId(run(staff.ctx, { officerId: officer.id, email: "Ann.Reuse@Kopi.example" }))).toBe(contactId);
    expect(await contactCount(staff.workspaceId)).toBe(before);
    expect((await db.companyOfficer.findUniqueOrThrow({ where: { id: officer.id } })).contactId).toBe(contactId);
    expect(await db.auditLog.findFirst({ where: { workspaceId: staff.workspaceId, action: "CONTACT_LINKED", resourceId: contactId } })).not.toBeNull();
    expect(await db.auditLog.findFirst({ where: { workspaceId: staff.workspaceId, action: "COMPANY_OFFICER_UPDATED", resourceId: staff.company.id, summary: "Linked officer Ann Reuse to a contact" } })).not.toBeNull();
  });

  it("writes nothing and names the contact when the email belongs to someone else", async () => {
    const contactId = await makeContact(staff, "Lee Wei Ling", "wei.ling.lee@kopi.example");
    const officer = await makeOfficer(staff, "Lee Wei Hock");
    const before = { contacts: await contactCount(staff.workspaceId), details: await db.contactDetail.count({ where: { contactId } }), audit: await auditCount(staff.workspaceId) };
    const result = await run(staff.ctx, { officerId: officer.id, email: "wei.ling.lee@kopi.example" });
    expect(result).toEqual({ ok: true, outcome: { kind: "other-name", name: "Lee Wei Ling" } });
    expect(await contactCount(staff.workspaceId)).toBe(before.contacts);
    expect(await db.contactDetail.count({ where: { contactId } })).toBe(before.details);
    expect(await auditCount(staff.workspaceId)).toBe(before.audit);
    expect((await db.companyOfficer.findUniqueOrThrow({ where: { id: officer.id } })).contactId).toBeNull();
  });

  it("keeps the link an officer already has, and writes nothing new", async () => {
    const contactId = await makeContact(staff, "Tan Boon Keat", "boon.keat@kopi.example");
    const officer = await makeOfficer(staff, "Tan Boon Keat", { contactId });
    const before = { contacts: await contactCount(staff.workspaceId), details: await db.contactDetail.count({ where: { contactId } }), audit: await auditCount(staff.workspaceId) };
    expect(await savedId(run(staff.ctx, { officerId: officer.id, email: "another.address@kopi.example" }))).toBe(contactId);
    expect(await contactCount(staff.workspaceId)).toBe(before.contacts);
    expect(await db.contactDetail.count({ where: { contactId } })).toBe(before.details);
    expect(await auditCount(staff.workspaceId)).toBe(before.audit);
  });

  it("says an existing signer is already one and links nothing", async () => {
    const contactId = await makeContact(staff, "Sue Ling Ho", "sue.ling@kopi.example");
    const officer = await makeOfficer(staff, "Sue Ling Ho");
    const result = await run(staff.ctx, { officerId: officer.id, email: "sue.ling@kopi.example", signerContactIds: [contactId] });
    expect(result).toEqual({ ok: true, outcome: { kind: "already-signer", name: "Sue Ling Ho" } });
    expect((await db.companyOfficer.findUniqueOrThrow({ where: { id: officer.id } })).contactId).toBeNull();
  });

  it("refuses another workspace's officer and writes nothing in either workspace", async () => {
    const officer = await db.companyOfficer.create({
      data: { workspaceId: other.workspaceId, companyId: other.company.id, role: "DIRECTOR", name: "Yap Other" },
    });
    const beforeStaff = await contactCount(staff.workspaceId);
    const beforeOther = await contactCount(other.workspaceId);
    const result = await run(staff.ctx, { officerId: officer.id, email: "yap.other@kopi.example" });
    expect(result.ok).toBe(false);
    expect(await contactCount(staff.workspaceId)).toBe(beforeStaff);
    expect(await contactCount(other.workspaceId)).toBe(beforeOther);
    expect((await db.companyOfficer.findUniqueOrThrow({ where: { id: officer.id } })).contactId).toBeNull();
  });

  it("does not reuse or name another workspace's contact with the same email", async () => {
    const elsewhere = await makeContact(other, "Elsewhere Person", "shared.elsewhere@kopi.example");
    const id = await savedId(run(staff.ctx, { name: "Local Person", email: "shared.elsewhere@kopi.example" }));
    expect(id).not.toBe(elsewhere);
    expect((await db.contact.findUniqueOrThrow({ where: { id } })).workspaceId).toBe(staff.workspaceId);
  });

  it("creates one contact when two saves for one officer and email run at once", async () => {
    const officer = await makeOfficer(staff, "Chua Hock Seng");
    const [a, b] = await Promise.all([
      savedId(run(staff.ctx, { officerId: officer.id, email: "hock.seng@kopi.example" })),
      savedId(run(staff.ctx, { officerId: officer.id, email: "hock.seng@kopi.example" })),
    ]);
    expect(a).toBe(b);
    expect(await contactNamed(staff.workspaceId, "Chua Hock Seng")).toBe(1);
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "COMPANY_OFFICER_UPDATED", summary: "Linked officer Chua Hock Seng to a contact" } })).toBe(1);
  });

  it("uses one contact for one officer given two different emails at once", async () => {
    const officer = await makeOfficer(staff, "Yeo Siew Lan");
    const [a, b] = await Promise.all([
      savedId(run(staff.ctx, { officerId: officer.id, email: "siew.lan@kopi.example" })),
      savedId(run(staff.ctx, { officerId: officer.id, email: "siew.lan.alt@kopi.example" })),
    ]);
    expect(a).toBe(b);
    expect(await contactNamed(staff.workspaceId, "Yeo Siew Lan")).toBe(1);
  });
});

describe("saveSignerContactAction: one person with several posts", () => {
  // One person has one ID number; three posts of one name without any are not known to be one (groupSamePerson).
  const post = (role: "DIRECTOR" | "MANAGING_DIRECTOR" | "CEO", name: string, { idNumber, ...extra }: { contactId?: string; idNumber?: string } = {}) =>
    db.companyOfficer.create({ data: { workspaceId: staff.workspaceId, companyId: staff.company.id, role, name, ...idNumberFields(idNumber), ...extra } });
  const contactOf = async (id: string) => (await db.companyOfficer.findUniqueOrThrow({ where: { id } })).contactId;
  const linkAudits = (name: string) =>
    db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "COMPANY_OFFICER_UPDATED", summary: "Linked officer " + name + " to a contact" } });

  it("creates one contact and links every post, with an audit entry for each", async () => {
    const name = "ZZ UX TEST Three Posts";
    const posts = [await post("DIRECTOR", name, { idNumber: "S1234567D" }), await post("MANAGING_DIRECTOR", name, { idNumber: "S1234567D" }), await post("CEO", name, { idNumber: "S1234567D" })];
    const contactId = await savedId(run(staff.ctx, { officerId: posts[0]!.id, email: "three.posts@kopi.example" }));
    for (const officer of posts) expect(await contactOf(officer.id)).toBe(contactId);
    expect(await contactNamed(staff.workspaceId, name)).toBe(1);
    expect(await linkAudits(name)).toBe(3);
  });

  it("links the other posts to the contact one post already has, also where the name is written another way", async () => {
    const contactId = await makeContact(staff, "ZZ UX TEST Spelt Otherwise", "spelt@kopi.example");
    const first = await post("DIRECTOR", "OTHERWISE, Spelt ZZ UX TEST", { idNumber: "S7654321Z" });
    const later = await post("CEO", "ZZ UX TEST Spelt Otherwise", { contactId, idNumber: "S7654321Z" });
    const before = await contactCount(staff.workspaceId);
    expect(await savedId(run(staff.ctx, { officerId: first.id, email: "spelt@kopi.example" }))).toBe(contactId);
    expect(await contactOf(first.id)).toBe(contactId);
    expect(await contactOf(later.id)).toBe(contactId);
    expect(await contactCount(staff.workspaceId)).toBe(before);
  });

  // Regression (M1b): it went to the contact of the same name, whoever that was.
  it("never links a post with no contact and no ID number to the contact of the same name", async () => {
    const name = "ZZ UX TEST Typed Twice";
    const contactId = await makeContact(staff, name, "typed.twice@kopi.example");
    const linked = await post("DIRECTOR", name, { contactId });
    const bare = await post("CEO", name);
    const own = await savedId(run(staff.ctx, { officerId: bare.id, email: "typed.other@kopi.example" }));
    expect(own).not.toBe(contactId);
    expect([await contactOf(bare.id), await contactOf(linked.id)]).toEqual([own, contactId]);
  });

  it("leaves a same-named record with a different ID number alone", async () => {
    const name = "ZZ UX TEST Namesake";
    const one = await post("DIRECTOR", name, { idNumber: "T0000001B" });
    const two = await post("CEO", name, { idNumber: "T0000002J" });
    await savedId(run(staff.ctx, { officerId: one.id, email: "namesake@kopi.example" }));
    expect(await contactOf(two.id)).toBeNull();
  });
});

describe("saveSignerContactAction: someone else", () => {
  it("creates an individual contact with the name and email as primary, with no officer link", async () => {
    const before = await contactCount(staff.workspaceId);
    const contactId = await savedId(run(staff.ctx, { name: "Hui Min Ong", email: "hui.min@kopi.example" }));
    expect(await contactCount(staff.workspaceId)).toBe(before + 1);
    const contact = await db.contact.findUniqueOrThrow({ where: { id: contactId } });
    expect(contact).toMatchObject({ contactType: "INDIVIDUAL", fullName: "Hui Min Ong" });
    expect(await db.contactDetail.findMany({ where: { contactId, detailType: "EMAIL" }, select: { value: true, isPrimary: true } })).toEqual([
      { value: "hui.min@kopi.example", isPrimary: true },
    ]);
    expect(await db.companyOfficer.count({ where: { contactId } })).toBe(0);
    expect(await db.auditLog.findFirst({ where: { workspaceId: staff.workspaceId, action: "CONTACT_CREATED", resourceId: contactId } })).not.toBeNull();
  });

  it("links to a contact with the same email under the same name, in other case", async () => {
    const contactId = await makeContact(staff, "Ann Manual", "ann.manual@kopi.example");
    const before = await contactCount(staff.workspaceId);
    expect(await run(staff.ctx, { name: "ann manual", email: "ANN.Manual@Kopi.example" })).toMatchObject({ ok: true, outcome: { kind: "existing", contactId } });
    expect(await contactCount(staff.workspaceId)).toBe(before);
  });

  it("links to the contact holding the email under another name, writing nothing", async () => {
    const contactId = await makeContact(staff, "Pat Seah", "pat.seah@kopi.example");
    const before = await contactCount(staff.workspaceId);
    expect(await run(staff.ctx, { name: "Pat Lee", email: "pat.seah@kopi.example" })).toEqual({
      ok: true,
      outcome: { kind: "existing", contactId, name: "Pat Seah" },
    });
    expect(await contactCount(staff.workspaceId)).toBe(before);
    expect(await db.contactDetail.count({ where: { contactId } })).toBe(1);
  });

  it("does not match a different email through the underscore wildcard", async () => {
    await makeContact(staff, "Mei Xling", "meixling@kopi.example");
    const created = await savedId(run(staff.ctx, { name: "Mei Ling", email: "mei_ling@kopi.example" }));
    expect((await db.contact.findUniqueOrThrow({ where: { id: created } })).fullName).toBe("Mei Ling");
    expect(await run(staff.ctx, { name: "Mei Ling", email: "Mei_Ling@Kopi.example" })).toMatchObject({ ok: true, outcome: { kind: "existing", contactId: created } });
  });

  it("does not reuse an archived contact", async () => {
    const old = await makeContact(staff, "Tomas Archived", "tomas.old@kopi.example");
    await db.contact.update({ where: { id: old }, data: { deletedAt: new Date() } });
    const fresh = await savedId(run(staff.ctx, { name: "Tomas Archived", email: "tomas.old@kopi.example" }));
    expect(fresh).not.toBe(old);
  });

  it("says an existing signer is already one, and writes nothing", async () => {
    const contactId = await makeContact(staff, "Goh Mei Qi", "mei.qi@kopi.example");
    const before = await contactCount(staff.workspaceId);
    expect(await run(staff.ctx, { name: "Goh Mei Qi", email: "mei.qi@kopi.example", signerContactIds: [contactId] })).toEqual({
      ok: true,
      outcome: { kind: "already-signer", name: "Goh Mei Qi" },
    });
    expect(await contactCount(staff.workspaceId)).toBe(before);
  });

  it("creates one contact when two saves with the same name and email run at once", async () => {
    const results = await Promise.all([
      run(staff.ctx, { name: "Kok Wei Lim", email: "kok.wei@kopi.example" }),
      run(staff.ctx, { name: "Kok Wei Lim", email: "kok.wei@kopi.example" }),
    ]);
    expect(results.map((result) => (result.ok ? result.outcome.kind : "failed")).sort()).toEqual(["existing", "saved"]);
    expect(await contactNamed(staff.workspaceId, "Kok Wei Lim")).toBe(1);
  });

  it("creates a contact from the name alone when there is no email", async () => {
    const contactId = await savedId(run(staff.ctx, { name: "ZZ UX TEST No Email", email: "" }));
    expect(await db.contact.findUniqueOrThrow({ where: { id: contactId } })).toMatchObject({ fullName: "ZZ UX TEST No Email" });
    expect(await db.contactDetail.count({ where: { contactId } })).toBe(0);
  });

  it("links to the contact that holds the email for one company only", async () => {
    const contactId = await makeContact(staff, "ZZ UX TEST Tied", "tied.main@example.com");
    await db.contactDetail.create({ data: { workspaceId: staff.workspaceId, contactId, companyId: staff.company.id, detailType: "EMAIL", value: "tied.company@example.com" } });
    expect(await run(staff.ctx, { name: "ZZ UX TEST Other Name", email: "tied.company@example.com" })).toMatchObject({ ok: true, outcome: { kind: "existing", contactId } });
  });

  it("refuses a bad email and writes nothing", async () => {
    const result = await run(staff.ctx, { name: "Bad Email Person", email: "not-an-email" });
    expect(result.ok).toBe(false);
    expect(await contactNamed(staff.workspaceId, "Bad Email Person")).toBe(0);
  });
});

describe("saveSignerContactAction: permissions", () => {
  it("refuses without contacts create, naming no contact", async () => {
    const reader = await makeStaff("signer-contact-no-create", [
      ["contacts", "READ"],
      ["companies", "UPDATE"],
    ]);
    const before = await contactCount(reader.workspaceId);
    const result = await run(reader.ctx, { name: "Yip Hong", email: "yip.hong@kopi.example" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).not.toContain("Yip Hong");
    expect(await contactCount(reader.workspaceId)).toBe(before);
  });

  it("refuses an officer without companies update, but still saves someone else", async () => {
    const creator = await makeStaff("signer-contact-no-officer-edit", [
      ["contacts", "CREATE"],
      ["contacts", "READ"],
    ]);
    const officer = await makeOfficer(creator, "Ong Teck Hua");
    const officerResult = await run(creator.ctx, { officerId: officer.id, email: "teck.hua@kopi.example" });
    expect(officerResult.ok).toBe(false);
    expect((await db.companyOfficer.findUniqueOrThrow({ where: { id: officer.id } })).contactId).toBeNull();
    expect(await savedId(run(creator.ctx, { name: "Ong Teck Hua", email: "teck.hua@kopi.example" }))).toBeTruthy();
  });

  it("says no name for another contact or an existing signer without contacts read", async () => {
    const blind = await makeStaff("signer-contact-no-read", [["contacts", "CREATE"]]);
    const held = await makeContact(blind, "Pat Seah Blind", "pat.blind@kopi.example");
    expect(await savedId(run(blind.ctx, { name: "Pat Lee Blind", email: "pat.lee.blind@kopi.example" }))).toBeTruthy();
    expect(await run(blind.ctx, { name: "Pat Lee", email: "pat.blind@kopi.example" })).toEqual({ ok: true, outcome: { kind: "existing", contactId: held, name: null } });
    expect(await run(blind.ctx, { name: "Pat Seah Blind", email: "pat.blind@kopi.example", signerContactIds: [held] })).toEqual({
      ok: true,
      outcome: { kind: "already-signer", name: null },
    });
  });
});
