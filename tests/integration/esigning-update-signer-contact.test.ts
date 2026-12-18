import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { updateSignerContactAction } from "@/app/(staff)/documents/esigning/new/actions/update-signer-contact-action";
import { db } from "@/lib/db/client";
import { addContactDetail } from "@/server/contacts/add-contact-detail";
import { addContactCompanyDetail } from "@/server/contacts/add-contact-company-detail";
import { createContact } from "@/server/contacts/create-contact";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

const mocks = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => mocks.ctx }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let other: Awaited<ReturnType<typeof makeVaultUser>>;
let readerCtx: Ctx;
let contactId: string;
let harbourId: string;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeVaultUser("signer-contact-update", [
    ["contacts", "CREATE"],
    ["contacts", "READ"],
    ["contacts", "UPDATE"],
    ["companies", "READ"],
  ]);
  other = await makeVaultUser("signer-contact-other", [["contacts", "CREATE"], ["contacts", "UPDATE"]]);
  const role = await makeRole(staff.workspaceId, [["contacts", "READ"]]);
  const user = await makeUser({ name: "ZZ UX TEST Reader" });
  await makeMembership(user.id, staff.workspaceId, role.id);
  readerCtx = personCtx(user.id, staff.workspaceId, role.id);
  const harbour = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "200099905Z", name: "ZZ UX TEST Harbour Pte. Ltd." } });
  harbourId = harbour.id;
  contactId = (await createContact(staff.ctx, { contactType: "INDIVIDUAL", fullName: "ZZ UX TEST Lim Wei" })).id;
});

afterAll(async () => {
  if (staff) await deleteTestWorkspace(db, staff.workspaceId);
  if (other) await deleteTestWorkspace(db, other.workspaceId);
});

async function emailsOf(): Promise<{ value: string; isPrimary: boolean; companyId: string | null }[]> {
  return db.contactDetail.findMany({
    where: { contactId, detailType: "EMAIL", deletedAt: null },
    select: { value: true, isPrimary: true, companyId: true },
    orderBy: { createdAt: "asc" },
  });
}

describe("updateSignerContactAction", () => {
  it("stores a primary email on the contact and writes an audit entry", async () => {
    mocks.ctx = staff.ctx;
    const result = await updateSignerContactAction({ contactId, email: " wei@zz-main.example ", companyId: null });
    expect(result).toEqual({ ok: true });
    expect(await emailsOf()).toEqual([{ value: "wei@zz-main.example", isPrimary: true, companyId: null }]);
    const audit = await db.auditLog.findFirst({ where: { workspaceId: staff.workspaceId, resourceId: contactId, action: "CONTACT_DETAIL_ADDED" } });
    expect(audit).not.toBeNull();
  });

  it("keeps the same address only once, ignoring case", async () => {
    mocks.ctx = staff.ctx;
    expect(await updateSignerContactAction({ contactId, email: "WEI@zz-main.example", companyId: null })).toEqual({ ok: true });
    expect(await emailsOf()).toHaveLength(1);
  });

  it("makes an address the contact already has the main one, without a copy", async () => {
    mocks.ctx = staff.ctx;
    await addContactDetail(staff.ctx, { contactId, detailType: "EMAIL", value: "wei.home@zz-test.example", isPrimary: false });
    expect(await updateSignerContactAction({ contactId, email: "WEI.HOME@zz-test.example", companyId: null })).toEqual({ ok: true });
    const rows = (await emailsOf()).sort((a, b) => a.value.localeCompare(b.value));
    expect(rows.map((row) => [row.value, row.isPrimary])).toEqual([
      ["wei.home@zz-test.example", true],
      ["wei@zz-main.example", false],
    ]);
  });

  it("is refused without contacts update, and stores nothing", async () => {
    const before = await emailsOf();
    mocks.ctx = readerCtx;
    const result = await updateSignerContactAction({ contactId, email: "lim@zz-test.example", companyId: null });
    expect(result.ok).toBe(false);
    expect(await emailsOf()).toEqual(before);
  });

  it("refuses a bad address", async () => {
    mocks.ctx = staff.ctx;
    const before = await emailsOf();
    const result = await updateSignerContactAction({ contactId, email: "not-an-email", companyId: null });
    expect(result.ok).toBe(false);
    expect(await emailsOf()).toEqual(before);
  });

  it("renames the contact and writes an audit entry", async () => {
    mocks.ctx = staff.ctx;
    const before = await db.auditLog.count({ where: { workspaceId: staff.workspaceId, resourceId: contactId } });
    expect(await updateSignerContactAction({ contactId, name: "ZZ UX TEST Lim Wei Two", companyId: null })).toEqual({ ok: true });
    const contact = await db.contact.findUnique({ where: { id: contactId } });
    expect(contact?.fullName).toBe("ZZ UX TEST Lim Wei Two");
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, resourceId: contactId } })).toBeGreaterThan(before);
  });

  it("with a company email, changes that company's row and leaves Main alone", async () => {
    mocks.ctx = staff.ctx;
    await addContactCompanyDetail(staff.ctx, { contactId, companyId: harbourId, detailType: "EMAIL", value: "wei@zz-harbour.example" });
    const mainBefore = (await emailsOf()).find((row) => row.companyId === null && row.isPrimary)?.value;
    expect(await updateSignerContactAction({ contactId, email: "wei@zz-harbour-2.example", companyId: harbourId })).toEqual({ ok: true });
    const rows = await emailsOf();
    expect(rows.find((row) => row.companyId === harbourId)?.value).toBe("wei@zz-harbour-2.example");
    expect(rows.find((row) => row.companyId === null && row.isPrimary)?.value).toBe(mainBefore);
  });

  it("with a company that has no email yet, changes Main", async () => {
    mocks.ctx = staff.ctx;
    const other2 = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "200099906Z", name: "ZZ UX TEST Cedar Pte. Ltd." } });
    expect(await updateSignerContactAction({ contactId, email: "wei@zz-main-3.example", companyId: other2.id })).toEqual({ ok: true });
    expect((await emailsOf()).find((row) => row.companyId === null && row.isPrimary)?.value).toBe("wei@zz-main-3.example");
  });

  it("treats another workspace's contact as not found and changes nothing there", async () => {
    mocks.ctx = staff.ctx;
    const outside = await createContact(other.ctx, { contactType: "INDIVIDUAL", fullName: "ZZ UX TEST Outside" });
    const result = await updateSignerContactAction({ contactId: outside.id, email: "o@zz-test.example", companyId: null });
    expect(result.ok).toBe(false);
    const rows = await db.contactDetail.count({ where: { contactId: outside.id, deletedAt: null } });
    expect(rows).toBe(0);
  });
});
