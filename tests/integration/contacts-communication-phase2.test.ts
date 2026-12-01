import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { listAuditForContact } from "@/server/audit-history/list-audit-for-contact";
import { listCommunications } from "@/server/communication/list-communications";
import { logCommunication } from "@/server/communication/log-communication";
import { removeCommunication } from "@/server/communication/remove-communication";
import { updateCommunication } from "@/server/communication/update-communication";
import { createContact } from "@/server/contacts/create-contact";
import { getContact } from "@/server/contacts/get-contact";
import { linkContactToCompany } from "@/server/contacts/link-contact-to-company";
import { listContacts } from "@/server/contacts/list-contacts";
import { saveContactForm } from "@/server/contacts/save-contact-form";
import { addContactDetail } from "@/server/contacts/add-contact-detail";
import { unlinkContactFromCompany } from "@/server/contacts/unlink-contact-from-company";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const ORIGINAL_KEY = process.env.ENCRYPTION_KEY;

async function setup(label: string, grants: [string, PermissionAction][]) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, grants as Parameters<typeof makeRole>[1]);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const kopi = await db.company.create({ data: { workspaceId: ws.id, uen: "201812345K", name: "Kopi Lane Holdings Pte. Ltd." } });
  return { ws, kopi, ctx: personCtx(user.id, ws.id, role.id) };
}

const ALL: [string, PermissionAction][] = [
  ["contacts", "READ"], ["contacts", "CREATE"], ["contacts", "UPDATE"], ["companies", "READ"], ["audit", "READ"],
  ["communication", "READ"], ["communication", "CREATE"], ["communication", "UPDATE"], ["communication", "DELETE"],
];

// A person logging gets the saved row back (an agent would get a proposal).
async function logRow(ctx: ReturnType<typeof personCtx>, input: Parameters<typeof logCommunication>[1]) {
  const result = await logCommunication(ctx, input);
  if ("kind" in result) throw new Error("Expected a saved row, got a proposal.");
  return result;
}

beforeAll(() => {
  process.env.ENCRYPTION_KEY = "ab".repeat(32);
});
afterAll(() => {
  if (ORIGINAL_KEY === undefined) delete process.env.ENCRYPTION_KEY;
  else process.env.ENCRYPTION_KEY = ORIGINAL_KEY;
});

describe("the main email and phone from the edit form", () => {
  const form = (contactId: string, email?: object, phone?: object) => ({ contact: { contactId, fullName: "Mei Ling Tan" }, email: email && { detailType: "EMAIL", ...email }, phone: phone && { detailType: "PHONE", ...phone } });

  it("adds, changes and removes the main email in one save, auditing each change", async () => {
    const { ctx } = await setup("p2-detail", ALL);
    const contact = await createContact(ctx, { fullName: "Mei Ling Tan" });
    expect((await saveContactForm(ctx, form(contact.id, { value: "mei@example.com" }, { value: "+65 8849 5113" }))).email).toBe("added");
    const saved = await getContact(ctx, { contactId: contact.id });
    const emailId = saved.details.find((row) => row.detailType === "EMAIL")!.id;
    expect((await saveContactForm(ctx, form(contact.id, { value: "mei@example.com", detailId: emailId, expected: "mei@example.com" }))).email).toBe("unchanged");
    expect((await saveContactForm(ctx, form(contact.id, { value: "mei.ling@example.com", detailId: emailId, expected: "mei@example.com" }))).email).toBe("changed");
    expect((await getContact(ctx, { contactId: contact.id })).details.map((row) => row.value).sort()).toEqual(["+65 8849 5113", "mei.ling@example.com"]);
    expect((await saveContactForm(ctx, form(contact.id, { value: "", detailId: emailId, expected: "mei.ling@example.com" }))).email).toBe("removed");
    expect((await getContact(ctx, { contactId: contact.id })).details.map((row) => row.detailType)).toEqual(["PHONE"]);
    const history = await listAuditForContact(ctx, { contactId: contact.id, limit: 50 });
    expect(history.map((row) => row.action)).toEqual(expect.arrayContaining(["CONTACT_DETAIL_ADDED", "CONTACT_DETAIL_UPDATED", "CONTACT_DETAIL_REMOVED"]));
  });

  it("notices a change made meanwhile and saves nothing, not even the name", async () => {
    const { ctx } = await setup("p2-detail-conflict", ALL);
    const contact = await createContact(ctx, { fullName: "Mei Ling Tan", details: [{ detailType: "EMAIL", value: "mei@example.com", purposes: [], isPrimary: true }] });
    const emailId = (await getContact(ctx, { contactId: contact.id })).details[0]!.id;
    await db.contactDetail.update({ where: { id: emailId }, data: { value: "someone.else@example.com" } });
    await expect(
      saveContactForm(ctx, { contact: { contactId: contact.id, fullName: "Renamed" }, email: { detailType: "EMAIL", value: "new@example.com", detailId: emailId, expected: "mei@example.com" } }),
    ).rejects.toBeInstanceOf(ConflictError);
    expect((await getContact(ctx, { contactId: contact.id })).contact.fullName).toBe("Mei Ling Tan");
  });

  it("makes an email already on file the main one instead of adding a copy, for a contact with two emails", async () => {
    const { ctx } = await setup("p2-detail-two", ALL);
    const contact = await createContact(ctx, { fullName: "Mei Ling Tan", details: [{ detailType: "EMAIL", value: "first@example.com", purposes: [], isPrimary: true }] });
    await addContactDetail(ctx, { contactId: contact.id, detailType: "EMAIL", value: "second@example.com" });
    const [first, second] = (await getContact(ctx, { contactId: contact.id })).details;
    const r = await saveContactForm(ctx, form(contact.id, { value: "SECOND@example.com", detailId: first!.id, expected: "first@example.com" }));
    expect(r.email).toBe("changed");
    const after = await getContact(ctx, { contactId: contact.id });
    expect(after.details.filter((row) => row.detailType === "EMAIL")).toHaveLength(1);
    expect(after.details[0]).toMatchObject({ id: second!.id, isPrimary: true });
  });

  it("does not check a saved odd value again, but checks a changed one; and refuses without update access", async () => {
    const { ctx, ws } = await setup("p2-detail-bad", ALL);
    const contact = await createContact(ctx, { fullName: "Mei Ling Tan" });
    const odd = await db.contactDetail.create({ data: { workspaceId: ws.id, contactId: contact.id, detailType: "EMAIL", value: "legacy-odd-value", purposes: [], isPrimary: true } });
    await saveContactForm(ctx, { contact: { contactId: contact.id, fullName: "Renamed" }, email: { detailType: "EMAIL", value: "legacy-odd-value", detailId: odd.id, expected: "legacy-odd-value" } });
    expect((await getContact(ctx, { contactId: contact.id })).contact.fullName).toBe("Renamed");
    await expect(saveContactForm(ctx, form(contact.id, { value: "not an email", detailId: odd.id, expected: "legacy-odd-value" }))).rejects.toBeInstanceOf(ValidationError);
    await expect(saveContactForm(ctx, form(contact.id, undefined, { value: "phone abc" }))).rejects.toBeInstanceOf(ValidationError);
    const reader = await setup("p2-detail-read", [["contacts", "READ"]]);
    await expect(saveContactForm(reader.ctx, form(contact.id, { value: "a@b.co" }))).rejects.toBeInstanceOf(PermissionError);
  });
});

describe("contact search by the last four characters of the ID", () => {
  it("finds a contact by the four characters the list shows, and not by four other characters", async () => {
    const { ctx } = await setup("p2-last4", ALL);
    const created = await createContact(ctx, { fullName: "Mei Ling Tan", identificationType: "NRIC", idNumber: "S1234567D" });
    const found = await listContacts(ctx, { search: "567d" }, { matchIdNumber: true });
    expect(found.map((row) => row.id)).toEqual([created.id]);
    expect(await listContacts(ctx, { search: "9999" }, { matchIdNumber: true })).toEqual([]);
    expect(await listContacts(ctx, { search: "567D" })).toEqual([]);
  });
});

describe("linking a role", () => {
  it("treats a role typed in another case as the same role", async () => {
    const { ctx, kopi } = await setup("p2-role", ALL);
    const contact = await createContact(ctx, { fullName: "Mei Ling Tan" });
    await linkContactToCompany(ctx, { companyId: kopi.id, contactId: contact.id, relationship: "DIRECTOR" });
    await expect(linkContactToCompany(ctx, { companyId: kopi.id, contactId: contact.id, relationship: "Director" })).rejects.toThrow("already holds");
    await linkContactToCompany(ctx, { companyId: kopi.id, contactId: contact.id, relationship: "Shareholder" });
    const shown = await getContact(ctx, { contactId: contact.id });
    expect(shown.companies.map((link) => link.relationship).sort()).toEqual(["DIRECTOR", "Shareholder"]);
    await unlinkContactFromCompany(ctx, { companyId: kopi.id, contactId: contact.id, relationship: "DIRECTOR" });
    expect((await getContact(ctx, { contactId: contact.id })).companies.map((link) => link.relationship)).toEqual(["Shareholder"]);
  });

  it("brings back the ended link for the role, in any case, and never leaves two active", async () => {
    const { ctx, kopi } = await setup("p2-role-again", ALL);
    const contact = await createContact(ctx, { fullName: "Mei Ling Tan" });
    await linkContactToCompany(ctx, { companyId: kopi.id, contactId: contact.id, relationship: "DIRECTOR" });
    await unlinkContactFromCompany(ctx, { companyId: kopi.id, contactId: contact.id, relationship: "DIRECTOR" });
    await linkContactToCompany(ctx, { companyId: kopi.id, contactId: contact.id, relationship: "director" });
    await expect(linkContactToCompany(ctx, { companyId: kopi.id, contactId: contact.id, relationship: "Director" })).rejects.toThrow("already holds");
    const rows = await db.companyContact.findMany({ where: { companyId: kopi.id, contactId: contact.id } });
    expect(rows).toHaveLength(1);
    expect(rows.filter((row) => row.deletedAt === null)).toHaveLength(1);
  });
});

describe("the call log", () => {
  it("edits and removes a call logged by hand, with audit, and lists by several companies", async () => {
    const { ctx, kopi, ws } = await setup("p2-log", ALL);
    const harbour = await db.company.create({ data: { workspaceId: ws.id, uen: "201604421M", name: "Harbourline Logistics Pte. Ltd." } });
    const call = await logRow(ctx, { companyId: kopi.id, channel: "CALL", direction: "OUTBOUND", body: "Asked about the October statements" });
    await logRow(ctx, { companyId: harbour.id, channel: "NOTE", direction: "OUTBOUND", body: "Other company note" });
    const both = await listCommunications(ctx, { companyIds: [kopi.id, harbour.id] });
    expect(both).toHaveLength(2);
    expect((await listCommunications(ctx, { companyIds: [kopi.id] })).map((row) => row.id)).toEqual([call.id]);

    await updateCommunication(ctx, { communicationId: call.id, channel: "MEETING", direction: "INBOUND", subject: "Statements", body: "Met about the statements" });
    const edited = await db.communication.findUniqueOrThrow({ where: { id: call.id } });
    expect(edited).toMatchObject({ channel: "MEETING", direction: "INBOUND", subject: "Statements", body: "Met about the statements" });
    expect(edited.sentAt?.getTime()).toBe(call.sentAt?.getTime());

    await removeCommunication(ctx, { communicationId: call.id });
    expect(await db.communication.findUnique({ where: { id: call.id } })).toBeNull();
    const audit = await db.auditLog.findMany({ where: { workspaceId: ws.id, resource: "communication", resourceId: call.id }, orderBy: { at: "asc" } });
    expect(audit.map((row) => row.action)).toEqual(["COMMUNICATION_LOGGED", "COMMUNICATION_UPDATED", "COMMUNICATION_REMOVED"]);
  });

  it("refuses client emails the app sent, mailbox mail, texts and portal messages, in both services", async () => {
    const { ctx, kopi, ws } = await setup("p2-log-guard", ALL);
    const mk = (channel: "EMAIL_CHANNEL" | "SMS_CHANNEL" | "PORTAL_MESSAGE_CHANNEL", externalMessageId: string | null) =>
      db.communication.create({ data: { workspaceId: ws.id, companyId: kopi.id, channel, direction: "OUTBOUND", body: "Statements attached", externalMessageId, sentAt: new Date() } });
    // The first is what sendClientEmail writes: an email with no external message id.
    for (const row of [await mk("EMAIL_CHANNEL", null), await mk("EMAIL_CHANNEL", "ext-1"), await mk("SMS_CHANNEL", null), await mk("PORTAL_MESSAGE_CHANNEL", null)]) {
      await expect(updateCommunication(ctx, { communicationId: row.id, channel: "NOTE", direction: "OUTBOUND", body: "changed" })).rejects.toBeInstanceOf(ValidationError);
      await expect(removeCommunication(ctx, { communicationId: row.id })).rejects.toBeInstanceOf(ValidationError);
      expect(await db.communication.findUnique({ where: { id: row.id } })).not.toBeNull();
    }
    const note = await logRow(ctx, { companyId: kopi.id, channel: "NOTE", direction: "OUTBOUND", body: "A note" });
    await expect(updateCommunication(ctx, { communicationId: note.id, channel: "EMAIL_CHANNEL", direction: "OUTBOUND", body: "x" })).rejects.toBeInstanceOf(ValidationError);
  });

  it("keeps the notes out of the audit entries and needs the right access", async () => {
    const { ctx, kopi, ws } = await setup("p2-log-privacy", ALL);
    const note = await logRow(ctx, { companyId: kopi.id, channel: "NOTE", direction: "OUTBOUND", subject: "Statements", body: "Client SECRET-DETAIL-123 asked about tax" });
    await updateCommunication(ctx, { communicationId: note.id, channel: "NOTE", direction: "OUTBOUND", subject: "Statements", body: "Edited SECRET-DETAIL-456" });
    await removeCommunication(ctx, { communicationId: note.id });
    const audit = await db.auditLog.findMany({ where: { workspaceId: ws.id, resource: "communication", resourceId: note.id, action: { in: ["COMMUNICATION_UPDATED", "COMMUNICATION_REMOVED"] } } });
    expect(audit).toHaveLength(2);
    const text = JSON.stringify(audit.map((row) => [row.before, row.after, row.summary]));
    expect(text).not.toContain("SECRET-DETAIL");
    expect(text).toContain("bodyLength");
    expect(text).toContain("bodyHash");
    expect(text).toContain("Statements");
    const keep = await logRow(ctx, { companyId: kopi.id, channel: "NOTE", direction: "OUTBOUND", body: "A note" });
    const reader = await setup("p2-log-reader", [["communication", "READ"], ["communication", "CREATE"]]);
    await expect(updateCommunication(reader.ctx, { communicationId: keep.id, channel: "NOTE", direction: "OUTBOUND", body: "x" })).rejects.toBeInstanceOf(PermissionError);
    await expect(removeCommunication(reader.ctx, { communicationId: keep.id })).rejects.toBeInstanceOf(PermissionError);
  });

  it("refuses an agent for edit and remove, and filters channels in the query", async () => {
    const { ctx, kopi } = await setup("p2-log-agent", ALL);
    const note = await logRow(ctx, { companyId: kopi.id, channel: "NOTE", direction: "OUTBOUND", body: "A note" });
    await logRow(ctx, { companyId: kopi.id, channel: "EMAIL_CHANNEL", direction: "OUTBOUND", body: "An email" });
    const agent = { ...ctx, actor: "agent", channel: "mcp", actorName: "Score" } as typeof ctx;
    await expect(updateCommunication(agent, { communicationId: note.id, channel: "NOTE", direction: "OUTBOUND", body: "x" })).rejects.toBeInstanceOf(PermissionError);
    await expect(removeCommunication(agent, { communicationId: note.id })).rejects.toBeInstanceOf(PermissionError);
    const calls = await listCommunications(ctx, { channels: ["CALL", "MEETING", "NOTE", "SMS_CHANNEL", "PORTAL_MESSAGE_CHANNEL"] });
    expect(calls.map((row) => row.channel)).toEqual(["NOTE"]);
  });
});
