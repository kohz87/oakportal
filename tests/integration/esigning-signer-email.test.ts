import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { saveSignerEmailAction } from "@/app/(staff)/documents/esigning/new/actions/save-signer-email-action";
import { db } from "@/lib/db/client";
import { addContactDetail } from "@/server/contacts/add-contact-detail";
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
let readerCtx: Ctx;
let contactId: string;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeVaultUser("signer-email", [
    ["contacts", "CREATE"],
    ["contacts", "READ"],
    ["contacts", "UPDATE"],
  ]);
  const role = await makeRole(staff.workspaceId, [["contacts", "READ"]]);
  const user = await makeUser({ name: "Read Only" });
  await makeMembership(user.id, staff.workspaceId, role.id);
  readerCtx = personCtx(user.id, staff.workspaceId, role.id);
  const contact = await createContact(staff.ctx, { contactType: "INDIVIDUAL", fullName: "Mei Ling Tan" });
  contactId = contact.id;
});

afterAll(async () => {
  if (staff) await deleteTestWorkspace(db, staff.workspaceId);
});

async function emailsOf(): Promise<{ value: string; isPrimary: boolean }[]> {
  return db.contactDetail.findMany({
    where: { contactId, detailType: "EMAIL", deletedAt: null },
    select: { value: true, isPrimary: true },
  });
}

describe("saveSignerEmailAction", () => {
  it("stores a primary email on the contact and writes an audit entry", async () => {
    mocks.ctx = staff.ctx;
    const result = await saveSignerEmailAction({ contactId, email: " mei.ling@kopi.example " });
    expect(result).toEqual({ ok: true });
    expect(await emailsOf()).toEqual([{ value: "mei.ling@kopi.example", isPrimary: true }]);
    const audit = await db.auditLog.findFirst({
      where: { workspaceId: staff.workspaceId, resourceId: contactId, action: "CONTACT_DETAIL_ADDED" },
    });
    expect(audit).not.toBeNull();
  });

  it("adds the same address only once, ignoring case", async () => {
    mocks.ctx = staff.ctx;
    const result = await saveSignerEmailAction({ contactId, email: "MEI.LING@kopi.example" });
    expect(result).toEqual({ ok: true });
    expect(await emailsOf()).toHaveLength(1);
  });

  it("makes an address the contact already has the main one, without a copy", async () => {
    mocks.ctx = staff.ctx;
    await addContactDetail(staff.ctx, { contactId, detailType: "EMAIL", value: "mei.home@kopi.example", isPrimary: false });
    expect(await saveSignerEmailAction({ contactId, email: "MEI.HOME@kopi.example" })).toEqual({ ok: true });
    expect((await emailsOf()).sort((a, b) => a.value.localeCompare(b.value))).toEqual([
      { value: "mei.home@kopi.example", isPrimary: true },
      { value: "mei.ling@kopi.example", isPrimary: false },
    ]);
    const audit = await db.auditLog.findFirst({ where: { workspaceId: staff.workspaceId, resourceId: contactId, action: "CONTACT_DETAIL_UPDATED" } });
    expect(audit).not.toBeNull();
  });

  it("is refused without contacts update, and stores nothing", async () => {
    const before = await emailsOf();
    mocks.ctx = readerCtx;
    const result = await saveSignerEmailAction({ contactId, email: "ravi.kumar@kopi.example" });
    expect(result.ok).toBe(false);
    expect(await emailsOf()).toEqual(before);
  });

  it("refuses a bad address", async () => {
    mocks.ctx = staff.ctx;
    const result = await saveSignerEmailAction({ contactId, email: "not-an-email" });
    expect(result.ok).toBe(false);
    expect(await emailsOf()).toHaveLength(2);
  });
});
