import "./load-test-env";
import { beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { addOfficer } from "@/server/companies/add-officer";
import { createCompany } from "@/server/companies/create-company";
import { getScreeningSummary } from "@/server/companies/get-screening-summary";
import { listCompanies } from "@/server/companies/list-companies";
import { countContacts } from "@/server/contacts/count-contacts";
import { createContact } from "@/server/contacts/create-contact";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const FULL: [string, PermissionAction][] = [
  ["companies", "READ"],
  ["companies", "CREATE"],
  ["companies", "UPDATE"],
  ["contacts", "READ"],
  ["contacts", "CREATE"],
];

async function tenant(label: string, grants: [string, PermissionAction][] = FULL) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, ctx: personCtx(user.id, ws.id, role.id) };
}

describe("client list services used by the mockup layout", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("summarises possible screening matches and high-risk clients", async () => {
    const { ctx } = await tenant("co-screen");
    const a = await createCompany(ctx, { uen: "202699101K", name: "Meranti Bio Labs" });
    const b = await createCompany(ctx, { uen: "202699102K", name: "Kopi Lane Holdings" });
    await db.company.update({ where: { id: a.id }, data: { screeningStatus: "Possible match" } });
    await db.company.update({ where: { id: b.id }, data: { riskRating: "HIGH", screeningStatus: "Clear" } });
    const summary = await getScreeningSummary(ctx);
    expect(summary.possible.map((c) => c.name)).toEqual(["Meranti Bio Labs"]);
    expect(summary.highRiskCount).toBe(1);
  });

  it("says screening has run only once a live company of this workspace has a screening date", async () => {
    const { ctx } = await tenant("co-screened");
    const other = await tenant("co-screened-other");
    const live = await createCompany(ctx, { uen: "202699103K", name: "Meranti Bio Labs" });
    const gone = await createCompany(ctx, { uen: "202699104K", name: "Kopi Lane Holdings" });
    const theirs = await createCompany(other.ctx, { uen: "202699105K", name: "Teh Tarik Trading" });
    const screenedAt = new Date("2026-12-01T00:00:00Z");
    await db.company.update({ where: { id: live.id }, data: { screeningStatus: "Clear" } });
    await db.company.update({ where: { id: gone.id }, data: { screenedAt, deletedAt: screenedAt } });
    await db.company.update({ where: { id: theirs.id }, data: { screenedAt } });
    expect((await getScreeningSummary(ctx)).screened).toBe(false);
    await db.company.update({ where: { id: live.id }, data: { screenedAt } });
    expect((await getScreeningSummary(ctx)).screened).toBe(true);
  });

  it("refuses the screening summary without companies:read", async () => {
    const { ctx } = await tenant("co-screen-deny", [["contacts", "READ"]]);
    await expect(getScreeningSummary(ctx)).rejects.toBeInstanceOf(PermissionError);
  });

  it("counts live contacts in this workspace only", async () => {
    const one = await tenant("co-count-a");
    const two = await tenant("co-count-b");
    await createContact(one.ctx, { contactType: "INDIVIDUAL", fullName: "Mei Ling Tan" });
    await createContact(one.ctx, { contactType: "INDIVIDUAL", fullName: "Joyce Lee" });
    await createContact(two.ctx, { contactType: "INDIVIDUAL", fullName: "Daniel Koh" });
    expect(await countContacts(one.ctx)).toBe(2);
    expect(await countContacts(two.ctx)).toBe(1);
  });

  it("finds a company by an officer name", async () => {
    const { ctx } = await tenant("co-officer-search");
    const a = await createCompany(ctx, { uen: "202699201K", name: "Harbourline Logistics" });
    await createCompany(ctx, { uen: "202699202K", name: "Kopi Lane Holdings" });
    await addOfficer(ctx, { companyId: a.id, role: "DIRECTOR", name: "Mei Ling Tan" });
    const found = await listCompanies(ctx, { search: "Mei Ling" });
    expect(found.rows.map((row) => row.name)).toEqual(["Harbourline Logistics"]);
  });
});
