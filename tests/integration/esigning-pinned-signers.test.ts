import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { listPinnedSignersAction } from "@/app/(staff)/documents/esigning/new/actions/list-pinned-signers-action";
import { pinSignerAction } from "@/app/(staff)/documents/esigning/new/actions/pin-signer-action";
import { unpinSignerAction } from "@/app/(staff)/documents/esigning/new/actions/unpin-signer-action";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { createContact } from "@/server/contacts/create-contact";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const mocks = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => mocks.ctx }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

type Staff = Awaited<ReturnType<typeof makeVaultUser>>;
const made: Staff[] = [];
let staff: Staff;
let noCreate: Staff;
let noContacts: Staff;
let other: Staff;

async function makeStaff(label: string, grants: [string, "CREATE" | "READ" | "UPDATE"][]): Promise<Staff> {
  const s = await makeVaultUser(label, grants);
  made.push(s);
  return s;
}

function as(s: Staff) {
  mocks.ctx = s.ctx as Ctx;
  return s;
}

async function makeContact(s: Staff, fullName: string, email: string | null): Promise<string> {
  const details = email === null ? [] : [{ detailType: "EMAIL" as const, value: email, isPrimary: true }];
  const created = await createContact(s.ctx, { contactType: "INDIVIDUAL", fullName, details });
  return created.id;
}

const pinCount = (workspaceId: string, contactId: string) => db.esigningPinnedSigner.count({ where: { workspaceId, contactId } });
const auditCount = (workspaceId: string, action: string) => db.auditLog.count({ where: { workspaceId, action } });

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeStaff("pins", [
    ["esigning", "CREATE"],
    ["contacts", "CREATE"],
    ["contacts", "READ"],
  ]);
  noCreate = await makeStaff("pins-no-create", [
    ["contacts", "READ"],
  ]);
  noContacts = await makeStaff("pins-no-contacts", [["esigning", "CREATE"]]);
  other = await makeStaff("pins-other", [
    ["esigning", "CREATE"],
    ["contacts", "CREATE"],
    ["contacts", "READ"],
  ]);
});

afterAll(async () => {
  for (const s of made) await deleteTestWorkspace(db, s.workspaceId);
});

describe("pinned quick signers", () => {
  it("pins a contact with an email, lists it with its main email, and audits the pin", async () => {
    as(staff);
    const contactId = await makeContact(staff, "ZZ UX TEST Pin One", "pin.one@kopi.example");
    expect(await pinSignerAction(contactId)).toEqual({ ok: true });
    const listed = await listPinnedSignersAction();
    expect(listed.ok && listed.pinned).toEqual([
      expect.objectContaining({ key: "pinned-" + contactId, name: "ZZ UX TEST Pin One", email: "pin.one@kopi.example", contactId, officerId: null }),
    ]);
    expect(await auditCount(staff.workspaceId, "ESIGNING_SIGNER_PINNED")).toBeGreaterThan(0);
  });

  it("pinning someone twice keeps one pin and writes one audit entry", async () => {
    as(staff);
    const contactId = await makeContact(staff, "ZZ UX TEST Pin Twice", "pin.twice@kopi.example");
    const before = await auditCount(staff.workspaceId, "ESIGNING_SIGNER_PINNED");
    await pinSignerAction(contactId);
    await pinSignerAction(contactId);
    expect(await pinCount(staff.workspaceId, contactId)).toBe(1);
    expect(await auditCount(staff.workspaceId, "ESIGNING_SIGNER_PINNED")).toBe(before + 1);
  });

  it("refuses a contact with no email, and writes nothing", async () => {
    as(staff);
    const contactId = await makeContact(staff, "ZZ UX TEST No Mail", null);
    const result = await pinSignerAction(contactId);
    expect(result).toMatchObject({ ok: false, error: "Save an email for ZZ UX TEST No Mail to Contacts first." });
    expect(await pinCount(staff.workspaceId, contactId)).toBe(0);
  });

  it("refuses without the esigning or contacts permission, for pin, unpin and list", async () => {
    as(noCreate);
    const contactId = await makeContact(staff, "ZZ UX TEST Denied", "denied@kopi.example");
    expect(await pinSignerAction(contactId)).toMatchObject({ ok: false });
    expect(await unpinSignerAction(contactId)).toMatchObject({ ok: false });
    expect(await listPinnedSignersAction()).toMatchObject({ ok: false });
    as(noContacts);
    expect(await pinSignerAction(contactId)).toMatchObject({ ok: false });
    expect(await unpinSignerAction(contactId)).toMatchObject({ ok: false });
    expect(await listPinnedSignersAction()).toMatchObject({ ok: false });
    expect(await pinCount(staff.workspaceId, contactId)).toBe(0);
  });

  it("does not pin or list another workspace's contact", async () => {
    as(other);
    const theirs = await makeContact(other, "ZZ UX TEST Other Firm", "other.firm@kopi.example");
    await pinSignerAction(theirs);
    as(staff);
    expect(await pinSignerAction(theirs)).toMatchObject({ ok: false });
    const listed = await listPinnedSignersAction();
    expect(listed.ok && listed.pinned.some((person) => person.contactId === theirs)).toBe(false);
  });

  it("does not list a pin whose contact is archived or whose email was removed", async () => {
    as(staff);
    const archived = await makeContact(staff, "ZZ UX TEST Archived", "archived@kopi.example");
    const removed = await makeContact(staff, "ZZ UX TEST Removed Mail", "removed.mail@kopi.example");
    await pinSignerAction(archived);
    await pinSignerAction(removed);
    await db.contact.update({ where: { id: archived }, data: { deletedAt: new Date() } });
    await db.contactDetail.updateMany({ where: { contactId: removed, detailType: "EMAIL" }, data: { deletedAt: new Date() } });
    const listed = await listPinnedSignersAction();
    expect(listed.ok && listed.pinned.map((person) => person.contactId)).not.toContain(archived);
    expect(listed.ok && listed.pinned.map((person) => person.contactId)).not.toContain(removed);
  });

  it("unpins and audits, and a second unpin writes nothing", async () => {
    as(staff);
    const contactId = await makeContact(staff, "ZZ UX TEST Unpin", "unpin@kopi.example");
    await pinSignerAction(contactId);
    expect(await unpinSignerAction(contactId)).toEqual({ ok: true });
    expect(await pinCount(staff.workspaceId, contactId)).toBe(0);
    const before = await auditCount(staff.workspaceId, "ESIGNING_SIGNER_UNPINNED");
    expect(await unpinSignerAction(contactId)).toEqual({ ok: true });
    expect(await auditCount(staff.workspaceId, "ESIGNING_SIGNER_UNPINNED")).toBe(before);
  });
});
