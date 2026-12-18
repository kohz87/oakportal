import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { mainContactDetail } from "@/lib/contacts/main-contact-detail";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { addContactCompanyDetail } from "@/server/contacts/add-contact-company-detail";
import { addContactDetail } from "@/server/contacts/add-contact-detail";
import { createContact } from "@/server/contacts/create-contact";
import { removeContactDetail } from "@/server/contacts/remove-contact-detail";
import { updateContactDetail } from "@/server/contacts/update-contact-detail";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let other: Awaited<ReturnType<typeof makeVaultUser>>;
let harbourId: string;
let cedarId: string;
let contactId: string;
let readerCtx: Ctx;
let noCompanyCtx: Ctx;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeVaultUser("contact-company-details", [
    ["contacts", "CREATE"],
    ["contacts", "READ"],
    ["contacts", "UPDATE"],
    ["companies", "READ"],
  ]);
  other = await makeVaultUser("contact-company-other", [["contacts", "CREATE"], ["contacts", "UPDATE"], ["companies", "READ"]]);
  const harbour = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "200099901Z", name: "ZZ UX TEST Harbour Pte. Ltd." } });
  const cedar = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "200099903Z", name: "ZZ UX TEST Cedar Pte. Ltd." } });
  harbourId = harbour.id;
  cedarId = cedar.id;
  const contact = await createContact(staff.ctx, { contactType: "INDIVIDUAL", fullName: "ZZ UX TEST Lim Wei" });
  contactId = contact.id;
  const readOnlyRole = await makeRole(staff.workspaceId, [["contacts", "READ"], ["companies", "READ"]]);
  const readOnlyUser = await makeUser({ name: "ZZ UX TEST Reader" });
  await makeMembership(readOnlyUser.id, staff.workspaceId, readOnlyRole.id);
  readerCtx = personCtx(readOnlyUser.id, staff.workspaceId, readOnlyRole.id);
  const noCompanyRole = await makeRole(staff.workspaceId, [["contacts", "UPDATE"]]);
  const noCompanyUser = await makeUser({ name: "ZZ UX TEST Editor" });
  await makeMembership(noCompanyUser.id, staff.workspaceId, noCompanyRole.id);
  noCompanyCtx = personCtx(noCompanyUser.id, staff.workspaceId, noCompanyRole.id);
});

afterAll(async () => {
  if (staff) await deleteTestWorkspace(db, staff.workspaceId);
  if (other) await deleteTestWorkspace(db, other.workspaceId);
});

const rowsOf = () => db.contactDetail.findMany({ where: { contactId, deletedAt: null }, orderBy: { createdAt: "asc" } });
const auditsOf = (action: string) => db.auditLog.count({ where: { workspaceId: staff.workspaceId, resourceId: contactId, action } });

describe("company-tied contact details", () => {
  it("adds an email and a phone for a company, never as Main, and audits each", async () => {
    await addContactDetail(staff.ctx, { contactId, detailType: "EMAIL", value: "wei@zz-main.example", isPrimary: true });
    await addContactCompanyDetail(staff.ctx, { contactId, companyId: harbourId, detailType: "EMAIL", value: "wei@zz-harbour.example" });
    await addContactCompanyDetail(staff.ctx, { contactId, companyId: harbourId, detailType: "PHONE", value: "+65 8000 0002" });
    const rows = await rowsOf();
    const tied = rows.filter((row) => row.companyId === harbourId);
    expect(tied.map((row) => [row.detailType, row.value, row.isPrimary])).toEqual([
      ["EMAIL", "wei@zz-harbour.example", false],
      ["PHONE", "+65 8000 0002", false],
    ]);
    expect(mainContactDetail(rows, "EMAIL")?.value).toBe("wei@zz-main.example");
    expect(await auditsOf("CONTACT_DETAIL_ADDED")).toBeGreaterThanOrEqual(3);
  });

  it("refuses the same value for the same company, ignoring case, and allows it for another company", async () => {
    await expect(
      addContactCompanyDetail(staff.ctx, { contactId, companyId: harbourId, detailType: "EMAIL", value: "WEI@zz-harbour.example" }),
    ).rejects.toThrow(ValidationError);
    await expect(
      addContactCompanyDetail(staff.ctx, { contactId, companyId: cedarId, detailType: "EMAIL", value: "WEI@zz-harbour.example" }),
    ).resolves.toEqual({ id: expect.any(String) });
  });

  it("refuses a bad email or phone and stores nothing", async () => {
    const before = (await rowsOf()).length;
    await expect(addContactCompanyDetail(staff.ctx, { contactId, companyId: harbourId, detailType: "EMAIL", value: "not-an-email" })).rejects.toThrow(ValidationError);
    await expect(addContactCompanyDetail(staff.ctx, { contactId, companyId: harbourId, detailType: "PHONE", value: "call me" })).rejects.toThrow(ValidationError);
    expect((await rowsOf()).length).toBe(before);
  });

  it("is refused without contacts update, or without companies read, and stores nothing", async () => {
    const before = (await rowsOf()).length;
    await expect(addContactCompanyDetail(readerCtx, { contactId, companyId: harbourId, detailType: "EMAIL", value: "a@zz-test.example" })).rejects.toThrow();
    await expect(addContactCompanyDetail(noCompanyCtx, { contactId, companyId: harbourId, detailType: "EMAIL", value: "a@zz-test.example" })).rejects.toThrow();
    expect((await rowsOf()).length).toBe(before);
  });

  it("treats another workspace's contact or company as not found and writes nothing", async () => {
    const outside = await createContact(other.ctx, { contactType: "INDIVIDUAL", fullName: "ZZ UX TEST Outside" });
    const before = (await rowsOf()).length;
    await expect(addContactCompanyDetail(staff.ctx, { contactId: outside.id, companyId: harbourId, detailType: "EMAIL", value: "o@zz-test.example" })).rejects.toThrow(NotFoundError);
    const foreign = await db.company.create({ data: { workspaceId: other.workspaceId, uen: "200099904Z", name: "ZZ UX TEST Foreign Pte. Ltd." } });
    await expect(addContactCompanyDetail(staff.ctx, { contactId, companyId: foreign.id, detailType: "EMAIL", value: "f@zz-test.example" })).rejects.toThrow(NotFoundError);
    expect((await rowsOf()).length).toBe(before);
  });

  it("changes a company detail's value, audits before and after, and writes nothing when unchanged", async () => {
    const row = (await rowsOf()).find((r) => r.companyId === cedarId);
    expect(row).toBeDefined();
    const audits = await auditsOf("CONTACT_DETAIL_UPDATED");
    await updateContactDetail(staff.ctx, { detailId: row!.id, value: "wei@zz-cedar.example", label: "Office" });
    const updated = await db.contactDetail.findUnique({ where: { id: row!.id } });
    expect(updated).toMatchObject({ value: "wei@zz-cedar.example", label: "Office", companyId: cedarId, isPrimary: false });
    const audit = await db.auditLog.findFirst({ where: { workspaceId: staff.workspaceId, resourceId: contactId, action: "CONTACT_DETAIL_UPDATED" } });
    expect(audit).not.toBeNull();
    expect(await auditsOf("CONTACT_DETAIL_UPDATED")).toBe(audits + 1);
    await updateContactDetail(staff.ctx, { detailId: row!.id, value: "wei@zz-cedar.example", label: "Office" });
    expect(await auditsOf("CONTACT_DETAIL_UPDATED")).toBe(audits + 1);
  });

  it("keeps the Main flag when a general email is edited, and refuses a duplicate for the same company", async () => {
    const main = (await rowsOf()).find((r) => r.value === "wei@zz-main.example")!;
    await updateContactDetail(staff.ctx, { detailId: main.id, value: "wei@zz-main-2.example", label: "Work" });
    const edited = await db.contactDetail.findUnique({ where: { id: main.id } });
    expect(edited).toMatchObject({ value: "wei@zz-main-2.example", isPrimary: true, companyId: null });
    await addContactCompanyDetail(staff.ctx, { contactId, companyId: harbourId, detailType: "EMAIL", value: "wei@zz-harbour-b.example" });
    const harbourRow = (await rowsOf()).find((r) => r.companyId === harbourId && r.value === "wei@zz-harbour.example")!;
    await expect(updateContactDetail(staff.ctx, { detailId: harbourRow.id, value: "WEI@zz-harbour-b.example" })).rejects.toThrow(ValidationError);
    await expect(updateContactDetail(staff.ctx, { detailId: harbourRow.id, value: "WEI@zz-cedar.example" })).resolves.toBeUndefined();
    await expect(updateContactDetail(staff.ctx, { detailId: harbourRow.id, value: "not-an-email" })).rejects.toThrow(ValidationError);
  });

  it("audits a change of purpose as that, with the old and new purpose", async () => {
    const main = (await rowsOf()).find((r) => r.value === "wei@zz-main-2.example")!;
    await updateContactDetail(staff.ctx, { detailId: main.id, value: main.value, label: "Home" });
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, resourceId: contactId, action: "CONTACT_DETAIL_UPDATED" }, orderBy: { at: "desc" } });
    expect(audit.summary).toBe("Changed the purpose of the email of ZZ UX TEST Lim Wei");
    expect(JSON.stringify(audit)).toContain("Home");
    expect(JSON.stringify(audit)).toContain("Work");
  });

  it("calls a detail of another type a detail in the audit summary", async () => {
    const { id } = await addContactDetail(staff.ctx, { contactId, detailType: "OTHER", value: "ZZ UX TEST handle" });
    await updateContactDetail(staff.ctx, { detailId: id, value: "ZZ UX TEST handle", label: "Chat" });
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, resourceId: contactId, action: "CONTACT_DETAIL_UPDATED" }, orderBy: { at: "desc" } });
    expect(audit.summary).toBe("Changed the purpose of the detail of ZZ UX TEST Lim Wei");
  });

  it("removes a company detail with an audit entry", async () => {
    const row = (await rowsOf()).find((r) => r.companyId === cedarId)!;
    await removeContactDetail(staff.ctx, { detailId: row.id });
    expect(await db.contactDetail.findUnique({ where: { id: row.id } })).toMatchObject({ deletedAt: expect.any(Date) });
    expect(await auditsOf("CONTACT_DETAIL_REMOVED")).toBeGreaterThanOrEqual(1);
  });
});
