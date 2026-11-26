import "./load-test-env";
import { beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { createContact } from "@/server/contacts/create-contact";
import { updateOfficer } from "@/server/companies/update-officer";
import { addOfficer } from "@/server/companies/add-officer";
import { addShareholder } from "@/server/companies/add-shareholder";
import { assignCompanyOwner } from "@/server/companies/assign-company-owner";
import { createCompany } from "@/server/companies/create-company";
import { endOfficer } from "@/server/companies/end-officer";
import { getCompany } from "@/server/companies/get-company";
import { listCompanies } from "@/server/companies/list-companies";
import { removeShareholder } from "@/server/companies/remove-shareholder";
import { restoreCompany } from "@/server/companies/restore-company";
import { setCompanyStage } from "@/server/companies/set-company-stage";
import { softDeleteCompany } from "@/server/companies/soft-delete-company";
import { updateCompany } from "@/server/companies/update-company";
import { upsertShareCapital } from "@/server/companies/upsert-share-capital";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const FULL: [string, PermissionAction][] = [
  ["companies", "READ"],
  ["companies", "CREATE"],
  ["companies", "UPDATE"],
  ["companies", "DELETE"],
];

async function tenant(label: string, grants: [string, PermissionAction][] = FULL) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, ctx: personCtx(user.id, ws.id, role.id) };
}

const KOPI = { uen: "202699001k", name: "Kopi Lane Holdings" };

describe("companies CRUD", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("creates, reads and updates a company, with an audit entry for the update", async () => {
    const { ws, ctx } = await tenant("co-crud");
    const created = await createCompany(ctx, { uen: KOPI.uen, name: KOPI.name });
    expect(created.uen).toBe("202699001K");
    expect(created.stage).toBe("PROSPECT");

    const got = await getCompany(ctx, { companyId: created.id });
    expect(got.company.name).toBe("Kopi Lane Holdings");

    await updateCompany(ctx, { companyId: created.id, name: "Kopi Lane Holdings Pte Ltd", riskRating: "LOW" });
    const audits = await db.auditLog.findMany({ where: { workspaceId: ws.id, action: "COMPANY_UPDATED" } });
    expect(audits).toHaveLength(1);
    expect(audits[0].before).toMatchObject({ name: "Kopi Lane Holdings" });
    expect(audits[0].after).toMatchObject({ name: "Kopi Lane Holdings Pte Ltd" });
  });

  it("rejects a second company with the same UEN in the workspace", async () => {
    const { ctx } = await tenant("co-dupe");
    await createCompany(ctx, { uen: KOPI.uen, name: KOPI.name });
    await expect(createCompany(ctx, { uen: KOPI.uen, name: "Another name" })).rejects.toBeInstanceOf(ConflictError);
  });

  it("moves stage and reflects it in the list counts", async () => {
    const { ctx } = await tenant("co-stage");
    const created = await createCompany(ctx, { uen: KOPI.uen, name: KOPI.name });
    await setCompanyStage(ctx, { companyId: created.id, stage: "ACTIVE" });
    const listed = await listCompanies(ctx, {});
    expect(listed.total).toBe(1);
    expect(listed.rows[0]).toMatchObject({ name: KOPI.name, stage: "ACTIVE" });
    expect(listed.stageCounts).toMatchObject({ PROSPECT: 0, ACTIVE: 1, DORMANT: 0 });
  });

  it("stores officer ID numbers encrypted and returns only last4", async () => {
    const { ws, ctx } = await tenant("co-officer");
    const created = await createCompany(ctx, { uen: KOPI.uen, name: KOPI.name });
    const officer = await addOfficer(ctx, {
      companyId: created.id,
      role: "DIRECTOR",
      name: "Mei Ling Tan",
      identificationType: "NRIC",
      idNumber: "S1234567D",
      appointmentDate: "2026-01-15",
    });
    expect(officer.idNumberLast4).toBe("567D");
    expect(JSON.stringify(officer)).not.toContain("S1234567D");

    const stored = await db.companyOfficer.findFirstOrThrow({ where: { id: officer.id } });
    expect(stored.idNumberEncrypted).not.toContain("S1234567D");
    const auditRows = await db.auditLog.findMany({ where: { workspaceId: ws.id } });
    expect(JSON.stringify(auditRows)).not.toContain("S1234567D");

    const got = await getCompany(ctx, { companyId: created.id });
    expect(got.company.currentOfficerCount).toBe(1);
    expect(JSON.stringify(got.officers)).not.toContain("idNumberEncrypted");

    await endOfficer(ctx, { companyId: created.id, officerId: officer.id, cessationDate: "2026-06-30" });
    const after = await getCompany(ctx, { companyId: created.id });
    expect(after.company.currentOfficerCount).toBe(0);
    await expect(
      endOfficer(ctx, { companyId: created.id, officerId: officer.id, cessationDate: "2025-12-31" }),
    ).rejects.toThrow(/before the appointment/);
  });

  it("keeps share counts as BigInt in the database and strings in results", async () => {
    const { ctx } = await tenant("co-shares");
    const created = await createCompany(ctx, { uen: KOPI.uen, name: KOPI.name });
    const holder = await addShareholder(ctx, {
      companyId: created.id,
      name: "Harbourline Logistics Pte Ltd",
      shareholderType: "CORPORATE",
      numberOfShares: "5000000000",
      percentageHeld: "50.00",
    });
    expect(holder.numberOfShares).toBe("5000000000");
    const row = await db.companyShareholder.findFirstOrThrow({ where: { id: holder.id } });
    expect(row.numberOfShares).toBe(BigInt("5000000000"));

    const capital = await upsertShareCapital(ctx, {
      companyId: created.id,
      numberOfShares: 100000,
      totalValueCents: 10000000,
    });
    expect(capital.totalValueCents).toBe("10000000");

    await removeShareholder(ctx, { companyId: created.id, shareholderId: holder.id });
    const got = await getCompany(ctx, { companyId: created.id });
    expect(got.shareholders).toHaveLength(0);
    expect(got.company.currentShareholderCount).toBe(0);
  });

  it("soft deletes, hides, and restores a company", async () => {
    const { ctx } = await tenant("co-delete");
    const created = await createCompany(ctx, { uen: KOPI.uen, name: KOPI.name });
    await softDeleteCompany(ctx, { companyId: created.id, reason: "Duplicate entry" });
    await expect(getCompany(ctx, { companyId: created.id })).rejects.toBeInstanceOf(NotFoundError);
    expect((await listCompanies(ctx, {})).total).toBe(0);
    expect((await listCompanies(ctx, { includeDeleted: true })).total).toBe(1);

    await restoreCompany(ctx, { companyId: created.id });
    expect((await getCompany(ctx, { companyId: created.id })).company.name).toBe(KOPI.name);
  });

  it("assigns an owner and shows the owner name in the list", async () => {
    const { ctx } = await tenant("co-owner");
    const created = await createCompany(ctx, { uen: KOPI.uen, name: KOPI.name });
    await assignCompanyOwner(ctx, { companyId: created.id, ownerUserId: ctx.userId! });
    const listed = await listCompanies(ctx, { ownerUserId: ctx.userId! });
    expect(listed.rows[0].ownerName).toBe("Mei Ling Tan");
  });

  it("denies create to a role without companies:create", async () => {
    const { ctx } = await tenant("co-readonly", [["companies", "READ"]]);
    await expect(createCompany(ctx, { uen: KOPI.uen, name: KOPI.name })).rejects.toBeInstanceOf(PermissionError);
  });

  it("does not let another workspace read or list a company", async () => {
    const owner = await tenant("co-tenant-a");
    const other = await tenant("co-tenant-b");
    const created = await createCompany(owner.ctx, { uen: KOPI.uen, name: KOPI.name });
    await expect(getCompany(other.ctx, { companyId: created.id })).rejects.toBeInstanceOf(NotFoundError);
    expect((await listCompanies(other.ctx, {})).total).toBe(0);
  });

  it("returns only a count of linked contacts to a role without contacts:read", async () => {
    const { ctx } = await tenant("co-contacts-gate", [...FULL, ["contacts", "READ"], ["contacts", "CREATE"], ["contacts", "UPDATE"]]);
    const created = await createCompany(ctx, { uen: KOPI.uen, name: KOPI.name });
    const contact = await createContact(ctx, { contactType: "INDIVIDUAL", fullName: "Mei Ling Tan" });
    await db.companyContact.create({
      data: { workspaceId: ctx.workspaceId, companyId: created.id, contactId: contact.id, relationship: "Director" },
    });
    const full = await getCompany(ctx, { companyId: created.id });
    expect(full.contacts).toHaveLength(1);
    const role = await makeRole(ctx.workspaceId, [["companies", "READ"]]);
    const user = await makeUser();
    await makeMembership(user.id, ctx.workspaceId, role.id);
    const limited = await getCompany(personCtx(user.id, ctx.workspaceId, role.id), { companyId: created.id });
    expect(limited.contactCount).toBe(1);
    expect(limited.contacts).toEqual([]);
    expect(JSON.stringify(limited.contacts)).not.toContain("Mei Ling Tan");
  });

  it("refuses an owner who is not a member of the workspace, in create, assign and update", async () => {
    const a = await tenant("co-owner-a");
    const b = await tenant("co-owner-b");
    await expect(
      createCompany(a.ctx, { uen: KOPI.uen, name: KOPI.name, ownerUserId: b.ctx.userId }),
    ).rejects.toBeInstanceOf(ValidationError);
    const created = await createCompany(a.ctx, { uen: KOPI.uen, name: KOPI.name });
    await expect(assignCompanyOwner(a.ctx, { companyId: created.id, ownerUserId: b.ctx.userId })).rejects.toBeInstanceOf(
      ValidationError,
    );
    await expect(
      updateCompany(a.ctx, { companyId: created.id, name: "Changed name", ownerUserId: b.ctx.userId }),
    ).rejects.toBeInstanceOf(ValidationError);
    const unchanged = await getCompany(a.ctx, { companyId: created.id });
    expect(unchanged.company.name).toBe(KOPI.name);
  });

  it("saves profile, owner, address and paid-up capital in one update", async () => {
    const { ctx } = await tenant("co-one-tx");
    const created = await createCompany(ctx, { uen: KOPI.uen, name: KOPI.name });
    await updateCompany(ctx, {
      companyId: created.id,
      name: "Kopi Lane Holdings Pte Ltd",
      ownerUserId: ctx.userId,
      registeredAddress: { streetName: "Kopi Lane", postalCode: "049712", level: "03", unit: "01" },
      paidUpCapital: { numberOfShares: "100000", totalValueCents: "10000000" },
    });
    const got = await getCompany(ctx, { companyId: created.id });
    expect(got.company.ownerName).toBe("Mei Ling Tan");
    expect(got.addresses[0]).toMatchObject({ addressType: "REGISTERED_OFFICE", isCurrent: true });
    expect(got.addresses[0].fullAddress).toBe("Kopi Lane, #03-01, Singapore 049712");
    expect(got.company.paidUpCapitalCents).toBe("10000000");
    // Saving the same address again adds no history row.
    await updateCompany(ctx, {
      companyId: created.id,
      registeredAddress: { streetName: "Kopi Lane", postalCode: "049712", level: "03", unit: "01" },
    });
    expect((await getCompany(ctx, { companyId: created.id })).addresses).toHaveLength(1);
  });

  it("creates a company with its address and capital together", async () => {
    const { ctx } = await tenant("co-create-full");
    const created = await createCompany(ctx, {
      uen: KOPI.uen,
      name: KOPI.name,
      registeredAddress: { streetName: "Kopi Lane", postalCode: "049712" },
      paidUpCapital: { numberOfShares: 1000, totalValueCents: 100000 },
    });
    const got = await getCompany(ctx, { companyId: created.id });
    expect(got.addresses).toHaveLength(1);
    expect(got.shareCapital).toHaveLength(1);
  });

  it("refuses changes to the officers of a deleted company and links to archived contacts", async () => {
    const { ctx } = await tenant("co-deleted-kids", [...FULL, ["contacts", "READ"], ["contacts", "CREATE"]]);
    const created = await createCompany(ctx, { uen: KOPI.uen, name: KOPI.name });
    const officer = await addOfficer(ctx, { companyId: created.id, role: "DIRECTOR", name: "Mei Ling Tan" });
    const contact = await createContact(ctx, { contactType: "INDIVIDUAL", fullName: "Harbourline Contact" });
    await db.contact.update({ where: { id: contact.id }, data: { deletedAt: new Date() } });
    await expect(
      updateOfficer(ctx, { companyId: created.id, officerId: officer.id, contactId: contact.id }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await softDeleteCompany(ctx, { companyId: created.id });
    await expect(updateOfficer(ctx, { companyId: created.id, officerId: officer.id, name: "New name" })).rejects.toBeInstanceOf(
      NotFoundError,
    );
    await expect(
      endOfficer(ctx, { companyId: created.id, officerId: officer.id, cessationDate: "2026-06-30" }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("rejects share counts and amounts above the 64-bit limit", async () => {
    const { ctx } = await tenant("co-bigint");
    const created = await createCompany(ctx, { uen: KOPI.uen, name: KOPI.name });
    await expect(
      upsertShareCapital(ctx, { companyId: created.id, numberOfShares: "99999999999999999999", totalValueCents: 1 }),
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      upsertShareCapital(ctx, { companyId: created.id, numberOfShares: "9223372036854775808", totalValueCents: 1 }),
    ).rejects.toBeInstanceOf(ValidationError);
    const ok = await upsertShareCapital(ctx, { companyId: created.id, numberOfShares: "9223372036854775807", totalValueCents: 1 });
    expect(ok.numberOfShares).toBe("9223372036854775807");
  });

  it("keeps a date-only field on the same calendar day (31 Dec stays 31 Dec)", async () => {
    const { ctx } = await tenant("co-dates");
    const created = await createCompany(ctx, { uen: KOPI.uen, name: KOPI.name, incorporationDate: "2020-12-31" });
    const row = await db.company.findFirstOrThrow({ where: { id: created.id } });
    expect(row.incorporationDate?.toISOString().slice(0, 10)).toBe("2020-12-31");
  });
});
