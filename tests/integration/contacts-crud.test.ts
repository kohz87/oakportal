import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { addContactDetail } from "@/server/contacts/add-contact-detail";
import { createContact } from "@/server/contacts/create-contact";
import { findDuplicateContacts } from "@/server/contacts/find-duplicate-contacts";
import { getContact } from "@/server/contacts/get-contact";
import { linkContactToCompany } from "@/server/contacts/link-contact-to-company";
import { unlinkContactFromCompany } from "@/server/contacts/unlink-contact-from-company";
import { listContacts } from "@/server/contacts/list-contacts";
import { mergeContacts } from "@/server/contacts/merge-contacts";
import { recordDuplicateDecision } from "@/server/contacts/record-duplicate-decision";
import { revealIdNumber } from "@/server/contacts/reveal-id-number";
import { searchPalette } from "@/server/shell/search-palette";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { makeMembership } from "./helpers/make-membership";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";

const ORIGINAL_KEY = process.env.ENCRYPTION_KEY;
const PLAIN_NRIC = "S1234567D";
const REASON = "Filing with ACRA";

async function setup(label: string, extra: [string, PermissionAction][] = []) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, [
    ["contacts", "READ"],
    ["contacts", "CREATE"],
    ["contacts", "UPDATE"],
    ...extra,
  ]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, ctx: personCtx(user.id, ws.id, role.id) };
}

beforeAll(() => {
  process.env.ENCRYPTION_KEY = "ab".repeat(32);
});

afterAll(() => {
  if (ORIGINAL_KEY === undefined) delete process.env.ENCRYPTION_KEY;
  else process.env.ENCRYPTION_KEY = ORIGINAL_KEY;
});

describe("contacts CRUD", () => {
  it("stores no plain ID number", async () => {
    const { ws, ctx } = await setup("contacts-store");
    const created = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: "s 1234567-d" });
    expect(created.idNumberMasked).toBe("S••••567D");
    const row = await db.contact.findUniqueOrThrow({ where: { id: created.id } });
    expect(row.workspaceId).toBe(ws.id);
    expect(row.idNumberLast4).toBe("567D");
    expect(row.idNumberHash).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(row)).not.toContain(PLAIN_NRIC);
    expect(JSON.stringify(row)).not.toContain("1234567");
  });

  it("refuses a second contact with the same ID type and number", async () => {
    const { ctx } = await setup("contacts-clash");
    await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: PLAIN_NRIC });
    await expect(
      createContact(ctx, { fullName: "Mei Ling Tan Two", identificationType: "NRIC", idNumber: PLAIN_NRIC }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("lists contacts with the ID number masked and never plain", async () => {
    const { ctx } = await setup("contacts-list");
    await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: PLAIN_NRIC });
    await createContact(ctx, { contactType: "CORPORATE", fullName: "Harbourline Logistics Pte Ltd" });
    const rows = await listContacts(ctx, { search: "mei ling" });
    expect(rows).toHaveLength(1);
    expect(rows[0].idNumberMasked).toBe("S••••567D");
    expect(JSON.stringify(rows)).not.toContain("1234567");
  });

  it("lists nationality and active company links, with company names only for roles that read companies", async () => {
    const { ws, ctx } = await setup("contacts-links", [["companies", "READ"]]);
    const created = await createContact(ctx, { fullName: "Mei Ling Tan", nationality: "Singaporean" });
    const company = await db.company.create({ data: { workspaceId: ws.id, uen: "201912345K", name: "Kopi Lane Holdings Pte Ltd" } });
    const ended = await db.company.create({ data: { workspaceId: ws.id, uen: "201912346K", name: "Harbourline Logistics Pte Ltd" } });
    await db.companyContact.create({ data: { workspaceId: ws.id, companyId: company.id, contactId: created.id, relationship: "Director" } });
    await db.companyContact.create({
      data: { workspaceId: ws.id, companyId: ended.id, contactId: created.id, relationship: "Director", deletedAt: new Date() },
    });
    const [row] = await listContacts(ctx, {});
    expect(row.nationality).toBe("Singaporean");
    expect(row.companies).toEqual([{ id: company.id, name: "Kopi Lane Holdings Pte Ltd" }]);
    const limitedRole = await makeRole(ws.id, [["contacts", "READ"]]);
    const noCompanies = personCtx(ctx.userId ?? "", ws.id, limitedRole.id);
    const [bare] = await listContacts(noCompanies, {});
    expect(bare.companies).toEqual([]);
  });

  it("creates optional email and phone details in the same transaction", async () => {
    const { ws, ctx } = await setup("contacts-details");
    const created = await createContact(ctx, {
      fullName: "Mei Ling Tan",
      details: [
        { detailType: "EMAIL", value: "mei.ling@example.test", purposes: ["Finance matters"], isPrimary: true },
        { detailType: "PHONE", value: "+65 6123 4567", isPrimary: true },
      ],
    });
    const view = await getContact(ctx, { contactId: created.id });
    expect(view.details).toHaveLength(2);
    expect(view.details).toEqual(expect.arrayContaining([expect.objectContaining({ detailType: "EMAIL", isPrimary: true })]));
    await expect(
      createContact(ctx, { fullName: "Kopi Lane Contact", details: [{ detailType: "EMAIL", value: "not-an-email" }] }),
    ).rejects.toThrow();
    expect(await db.contact.count({ where: { workspaceId: ws.id, fullName: "Kopi Lane Contact" } })).toBe(0);
  });

  it("leaves out a pair ruled out as not the same, until either record changes", async () => {
    const { ctx } = await setup("contacts-decided");
    const first = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: PLAIN_NRIC });
    const second = await createContact(ctx, { fullName: "M. L. Tan", identificationType: "OTHER", idNumber: "s1234567d" });
    await recordDuplicateDecision(ctx, {
      leftContactId: first.id,
      rightContactId: second.id,
      decision: "NOT_DUPLICATE",
      reason: "Different people",
    });
    expect(await findDuplicateContacts(ctx, { contactId: second.id })).toEqual([]);
    expect(await findDuplicateContacts(ctx, { contactId: first.id })).toEqual([]);
    await addContactDetail(ctx, { contactId: first.id, detailType: "EMAIL", value: "mei.ling@example.test" });
    expect(await findDuplicateContacts(ctx, { contactId: second.id })).toHaveLength(1);
  });

  it("reveals the full ID number and writes a VIEW audit entry", async () => {
    const { ws, ctx } = await setup("contacts-reveal");
    const created = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: PLAIN_NRIC });
    expect(await revealIdNumber(ctx, { contactId: created.id, reason: REASON })).toBe(PLAIN_NRIC);
    const views = await db.auditLog.findMany({
      where: { workspaceId: ws.id, action: "VIEW", resourceId: created.id },
    });
    expect(views).toHaveLength(1);
    expect(views[0].summary).toBe("Full ID number revealed. Reason: " + REASON);
    expect(views[0].after).toEqual({ reason: REASON });
  });

  it("refuses a reveal without a valid reason and writes no entry", async () => {
    const { ws, ctx } = await setup("contacts-reveal-reason");
    const created = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: PLAIN_NRIC });
    for (const reason of [undefined, "", "    ", "abcd", "a".repeat(201)]) {
      await expect(revealIdNumber(ctx, { contactId: created.id, reason })).rejects.toBeInstanceOf(ValidationError);
    }
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "VIEW", resourceId: created.id } })).toBe(0);
  });

  it("stores the reason masked when it holds an ID number", async () => {
    const { ws, ctx } = await setup("contacts-reveal-mask");
    const created = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: PLAIN_NRIC });
    await revealIdNumber(ctx, { contactId: created.id, reason: "Checking " + PLAIN_NRIC + " against ACRA" });
    const view = await db.auditLog.findFirstOrThrow({ where: { workspaceId: ws.id, action: "VIEW", resourceId: created.id } });
    expect(JSON.stringify(view)).not.toContain(PLAIN_NRIC);
    expect(view.summary).toContain("S••••567D");
  });

  it("trims the reason before it is audited", async () => {
    const { ws, ctx } = await setup("contacts-reveal-trim");
    const created = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: PLAIN_NRIC });
    await revealIdNumber(ctx, { contactId: created.id, reason: "  Correcting a record  " });
    const view = await db.auditLog.findFirstOrThrow({ where: { workspaceId: ws.id, action: "VIEW", resourceId: created.id } });
    expect(view.after).toEqual({ reason: "Correcting a record" });
  });

  it("finds a duplicate by ID hash", async () => {
    const { ctx } = await setup("contacts-dup");
    const first = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: PLAIN_NRIC });
    const second = await createContact(ctx, { fullName: "M. L. Tan", identificationType: "OTHER", idNumber: "s1234567d" });
    const found = await findDuplicateContacts(ctx, { contactId: second.id });
    expect(found).toEqual([expect.objectContaining({ contactId: first.id, reasons: ["SAME_ID_NUMBER"] })]);
  });

  it("merges links and details into the master and soft-deletes the source", async () => {
    const { ws, ctx } = await setup("contacts-merge", [["contacts", "DELETE"], ["companies", "READ"]]);
    const company = await db.company.create({
      data: { workspaceId: ws.id, uen: "201912345K", name: "Kopi Lane Holdings Pte Ltd" },
    });
    const master = await createContact(ctx, { fullName: "Mei Ling Tan" });
    const source = await createContact(ctx, { fullName: "Mei Ling Tan (old)" });
    await linkContactToCompany(ctx, { companyId: company.id, contactId: source.id, relationship: "Director" });
    await addContactDetail(ctx, { contactId: source.id, detailType: "EMAIL", value: "mei.ling@example.test" });

    const result = await mergeContacts(ctx, {
      masterContactId: master.id,
      sourceContactIds: [source.id],
      idempotencyKey: "merge-" + uniqueSuffix(),
    });
    expect(result.alreadyApplied).toBe(false);
    const view = await getContact(ctx, { contactId: master.id });
    expect(view.companies).toEqual([expect.objectContaining({ companyId: company.id, relationship: "Director" })]);
    expect(view.details).toEqual([expect.objectContaining({ detailType: "EMAIL", value: "mei.ling@example.test" })]);
    const sourceRow = await db.contact.findUniqueOrThrow({ where: { id: source.id } });
    expect(sourceRow.deletedAt).not.toBeNull();
    await expect(getContact(ctx, { contactId: source.id })).rejects.toThrow(/not found/i);
  });

  it("keeps no last four or first character for an ID number of 8 characters or fewer", async () => {
    const { ctx } = await setup("contacts-short-id");
    const created = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "PASSPORT", idNumber: "K3827109" });
    expect(created.idNumberMasked).toBe("••••");
    const row = await db.contact.findUniqueOrThrow({ where: { id: created.id } });
    expect(row.idNumberLast4).toBeNull();
    expect(row.idNumberPrefix).toBeNull();
    expect(row.idNumberEncrypted).not.toBeNull();
    expect(JSON.stringify(row)).not.toContain("7109");
    const [listed] = await listContacts(ctx, {});
    expect(listed.idNumberMasked).toBe("••••");
    expect((await getContact(ctx, { contactId: created.id })).contact.idNumberMasked).toBe("••••");
    const without = await createContact(ctx, { fullName: "Kopi Lane Contact" });
    expect(without.idNumberMasked).toBeNull();
  });

  it("refuses to reveal an ID number without contacts update", async () => {
    const { ws, ctx } = await setup("contacts-reveal-denied");
    const created = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: PLAIN_NRIC });
    const readOnly = await makeRole(ws.id, [["contacts", "READ"]]);
    const auditor = personCtx(ctx.userId ?? "", ws.id, readOnly.id);
    await expect(revealIdNumber(auditor, { contactId: created.id, reason: REASON })).rejects.toBeInstanceOf(PermissionError);
    expect(await db.auditLog.count({ where: { workspaceId: ws.id, action: "VIEW" } })).toBe(0);
  });

  it("finds a contact by an exact ID number and ignores partial ID text", async () => {
    const { ctx } = await setup("contacts-search-id");
    const created = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: PLAIN_NRIC });
    await createContact(ctx, { fullName: "Harbourline Logistics Pte Ltd", contactType: "CORPORATE" });
    const withId = { matchIdNumber: true };
    expect((await listContacts(ctx, { search: "s 1234567-d" }, withId)).map((r) => r.id)).toEqual([created.id]);
    expect(await listContacts(ctx, { search: "S12345" }, withId)).toEqual([]);
    // Off by default, so the search palette never confirms whose number it is.
    expect(await listContacts(ctx, { search: "s 1234567-d" })).toEqual([]);
    expect(await listContacts(ctx, { search: PLAIN_NRIC }, { matchIdNumber: false })).toEqual([]);
    // The palette goes through the same service and never matches an ID number.
    expect((await searchPalette(ctx, PLAIN_NRIC)).filter((item) => item.id.startsWith("contact-"))).toEqual([]);
  });

  it("hides company names on a contact for a role without companies read", async () => {
    const { ws, ctx } = await setup("contacts-names", [["companies", "READ"]]);
    const created = await createContact(ctx, { fullName: "Mei Ling Tan" });
    const company = await db.company.create({ data: { workspaceId: ws.id, uen: "201912345K", name: "Kopi Lane Holdings Pte Ltd" } });
    await linkContactToCompany(ctx, { companyId: company.id, contactId: created.id, relationship: "Director" });
    expect((await getContact(ctx, { contactId: created.id })).companies).toHaveLength(1);
    const limited = await makeRole(ws.id, [["contacts", "READ"]]);
    expect((await getContact(personCtx(ctx.userId ?? "", ws.id, limited.id), { contactId: created.id })).companies).toEqual([]);
  });

  it("merge needs contacts delete", async () => {
    const { ws, ctx } = await setup("contacts-merge-denied");
    const master = await createContact(ctx, { fullName: "Mei Ling Tan" });
    const source = await createContact(ctx, { fullName: "Mei Ling Tan (old)" });
    await expect(
      mergeContacts(ctx, { masterContactId: master.id, sourceContactIds: [source.id], idempotencyKey: "merge-" + uniqueSuffix() }),
    ).rejects.toBeInstanceOf(PermissionError);
    expect((await db.contact.findUniqueOrThrow({ where: { id: source.id } })).deletedAt).toBeNull();
    expect(ws.id).toBeTruthy();
  });

  it("merge moves officers, shareholders, charges and notes, and keeps one primary per type", async () => {
    const { ws, ctx } = await setup("contacts-merge-refs", [["contacts", "DELETE"]]);
    const company = await db.company.create({ data: { workspaceId: ws.id, uen: "201912345K", name: "Kopi Lane Holdings Pte Ltd" } });
    const master = await createContact(ctx, { fullName: "Mei Ling Tan", details: [{ detailType: "EMAIL", value: "mei.ling@example.test", isPrimary: true }] });
    const source = await createContact(ctx, {
      fullName: "Mei Ling Tan (old)",
      details: [
        { detailType: "EMAIL", value: "m.tan@example.test", isPrimary: true },
        { detailType: "PHONE", value: "+65 6123 4567", isPrimary: true },
      ],
    });
    const removed = await addContactDetail(ctx, { contactId: source.id, detailType: "PHONE", value: "+65 6999 0000" });
    await db.contactDetail.update({ where: { id: removed.id }, data: { deletedAt: new Date() } });
    await db.companyOfficer.create({ data: { workspaceId: ws.id, companyId: company.id, contactId: source.id, role: "DIRECTOR", name: "Mei Ling Tan" } });
    await db.companyShareholder.create({
      data: { workspaceId: ws.id, companyId: company.id, contactId: source.id, name: "Mei Ling Tan", numberOfShares: BigInt(100) },
    });
    await db.companyCharge.create({ data: { workspaceId: ws.id, companyId: company.id, chargeHolderId: source.id, chargeHolderName: "Mei Ling Tan" } });
    await db.noteTab.create({ data: { workspaceId: ws.id, contactId: source.id, title: "General" } });

    await mergeContacts(ctx, { masterContactId: master.id, sourceContactIds: [source.id], idempotencyKey: "merge-" + uniqueSuffix() });

    expect(await db.companyOfficer.count({ where: { contactId: master.id } })).toBe(1);
    expect(await db.companyShareholder.count({ where: { contactId: master.id } })).toBe(1);
    expect(await db.companyCharge.count({ where: { chargeHolderId: master.id } })).toBe(1);
    expect(await db.noteTab.count({ where: { contactId: master.id } })).toBe(1);
    expect(await db.companyOfficer.count({ where: { contactId: source.id } })).toBe(0);
    const details = await db.contactDetail.findMany({ where: { contactId: master.id } });
    expect(details.map((d) => d.value).sort()).toEqual(["+65 6123 4567", "m.tan@example.test", "mei.ling@example.test"]);
    expect(details.filter((d) => d.detailType === "EMAIL" && d.isPrimary)).toHaveLength(1);
    expect(details.find((d) => d.detailType === "EMAIL" && d.isPrimary)?.value).toBe("mei.ling@example.test");
    expect(details.filter((d) => d.detailType === "PHONE" && d.isPrimary)).toHaveLength(1);
    expect((await db.contactDetail.findUniqueOrThrow({ where: { id: removed.id } })).contactId).toBe(source.id);
  });

  it("merge moves the ID number to a master without one and clears the source", async () => {
    const { ctx } = await setup("contacts-merge-id", [["contacts", "DELETE"]]);
    const master = await createContact(ctx, { fullName: "Mei Ling Tan" });
    const source = await createContact(ctx, { fullName: "Mei Ling Tan (old)", identificationType: "NRIC", idNumber: PLAIN_NRIC });
    await mergeContacts(ctx, { masterContactId: master.id, sourceContactIds: [source.id], idempotencyKey: "merge-" + uniqueSuffix() });
    const masterRow = await db.contact.findUniqueOrThrow({ where: { id: master.id } });
    expect(masterRow.identificationType).toBe("NRIC");
    expect(masterRow.idNumberLast4).toBe("567D");
    expect(await revealIdNumber(ctx, { contactId: master.id, reason: REASON })).toBe(PLAIN_NRIC);
    const sourceRow = await db.contact.findUniqueOrThrow({ where: { id: source.id } });
    expect(sourceRow.deletedAt).not.toBeNull();
    expect([sourceRow.identificationType, sourceRow.idNumberEncrypted, sourceRow.idNumberHash, sourceRow.idNumberLast4, sourceRow.idNumberPrefix]).toEqual([null, null, null, null, null]);
    // The number is free to use again: a new contact with it clashes only with the master.
    await expect(createContact(ctx, { fullName: "Other", identificationType: "NRIC", idNumber: PLAIN_NRIC })).rejects.toBeInstanceOf(ConflictError);
  });

  it("merge keeps the master's ID number and still clears the source's", async () => {
    const { ctx } = await setup("contacts-merge-id-keep", [["contacts", "DELETE"]]);
    const master = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: PLAIN_NRIC });
    const source = await createContact(ctx, { fullName: "Mei Ling Tan (old)", identificationType: "PASSPORT", idNumber: "K3827109" });
    await mergeContacts(ctx, { masterContactId: master.id, sourceContactIds: [source.id], idempotencyKey: "merge-" + uniqueSuffix() });
    expect(await revealIdNumber(ctx, { contactId: master.id, reason: REASON })).toBe(PLAIN_NRIC);
    expect((await db.contact.findUniqueOrThrow({ where: { id: source.id } })).idNumberHash).toBeNull();
  });

  it("writes a second audit row on the company when a contact is linked or unlinked", async () => {
    const { ws, ctx } = await setup("contacts-company-audit");
    const person = await createContact(ctx, { fullName: "Mei Ling Tan" });
    const company = await db.company.create({ data: { workspaceId: ws.id, uen: "201912399K", name: "Kopi Lane Holdings Pte Ltd" } });
    await linkContactToCompany(ctx, { companyId: company.id, contactId: person.id, relationship: "Director" });
    await unlinkContactFromCompany(ctx, { companyId: company.id, contactId: person.id, relationship: "Director" });
    const rows = await db.auditLog.findMany({
      where: { workspaceId: ws.id, resource: "companies", resourceId: company.id },
      orderBy: { at: "asc" },
    });
    expect(rows.map((row) => row.action)).toEqual(["COMPANY_CONTACT_LINKED", "COMPANY_CONTACT_UNLINKED"]);
    expect(rows[0].summary).toContain("Mei Ling Tan");
    expect(rows[0].summary).toContain("Director");
    expect(rows[1].summary).toContain("Kopi Lane Holdings Pte Ltd");
    const contactRows = await db.auditLog.count({ where: { workspaceId: ws.id, resource: "contacts", resourceId: person.id, action: { in: ["CONTACT_LINKED", "CONTACT_UNLINKED"] } } });
    expect(contactRows).toBe(2);
  });
});
