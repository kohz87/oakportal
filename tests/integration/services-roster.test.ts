import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { createCompany } from "@/server/companies/create-company";
import { getServicesRoster } from "@/server/client-services/get-services-roster";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Regression: the Services page crashed because the roster read its warnings and billing signals before loading them.
describe("getServicesRoster", () => {
  it("loads the roster with a company, a family column and the billing flag", async () => {
    const ws = await makeWorkspace("roster");
    const role = await makeRole(ws.id, [
      ["companies", "CREATE"],
      ["companies", "READ"],
      ["services", "READ"],
    ]);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const company = await createCompany(ctx, { uen: "202699002K", name: "Harbourline Logistics" });
    const catalog = await makeServiceCatalog(ws.id);

    const roster = await getServicesRoster(ctx, {});

    expect(roster.rows.map((row) => row.companyName)).toContain("Harbourline Logistics");
    expect(roster.families.map((family) => family.id)).toContain(catalog.family.id);
    const row = roster.rows.find((r) => r.companyId === company.id);
    expect(row?.warnings).toEqual([]);
    expect(typeof roster.showBilling).toBe("boolean");
    expect(roster.statusCounts).toEqual({ active: 0, paused: 0, ended: 0 });
    expect(roster.serviceRows).toEqual([]);
  });

  it("counts the status tabs for the search text only", async () => {
    const ws = await makeWorkspace("roster-search-counts");
    const role = await makeRole(ws.id, [
      ["companies", "CREATE"],
      ["companies", "READ"],
      ["services", "READ"],
    ]);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const lantern = await createCompany(ctx, { uen: "202699003K", name: "Lantern Foods" });
    const orchid = await createCompany(ctx, { uen: "202699004K", name: "Orchid Supplies" });
    const catalog = await makeServiceCatalog(ws.id);
    const base = { workspaceId: ws.id, serviceVariantId: catalog.variant.id, serviceName: "Annual accounts", familyName: catalog.family.name, serviceCadence: "ANNUALLY" as const, startDate: new Date("2026-01-01T00:00:00Z") };
    await db.clientService.create({ data: { ...base, companyId: lantern.id, status: "ACTIVE" } });
    await db.clientService.create({ data: { ...base, companyId: orchid.id, status: "ACTIVE" } });
    await db.clientService.create({ data: { ...base, companyId: orchid.id, status: "PAUSED" } });

    expect((await getServicesRoster(ctx, {})).statusCounts).toEqual({ active: 2, paused: 1, ended: 0 });
    expect((await getServicesRoster(ctx, { q: "lantern" })).statusCounts).toEqual({ active: 1, paused: 0, ended: 0 });
    expect((await getServicesRoster(ctx, { q: "zzqqxx" })).statusCounts).toEqual({ active: 0, paused: 0, ended: 0 });
    // The family chip narrows the tab counts too, and a deleted company's services are not counted.
    expect((await getServicesRoster(ctx, { family: catalog.family.name })).statusCounts).toEqual({ active: 2, paused: 1, ended: 0 });
    expect((await getServicesRoster(ctx, { family: "No such family" })).statusCounts).toEqual({ active: 0, paused: 0, ended: 0 });
    await db.company.update({ where: { id: orchid.id }, data: { deletedAt: new Date() } });
    expect((await getServicesRoster(ctx, {})).statusCounts).toEqual({ active: 1, paused: 0, ended: 0 });
  });

  it("pages only the companies that have a service in the picked family", async () => {
    const ws = await makeWorkspace("roster-family-page");
    const role = await makeRole(ws.id, [
      ["companies", "CREATE"],
      ["companies", "READ"],
      ["services", "READ"],
    ]);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    // Alder sorts first but has no service in the picked family: it used to take the whole first page and leave the table empty.
    const alder = await createCompany(ctx, { uen: "202699011K", name: "ZZ UX TEST Alder" });
    const birch = await createCompany(ctx, { uen: "202699012K", name: "ZZ UX TEST Birch" });
    const catalog = await makeServiceCatalog(ws.id);
    const base = { workspaceId: ws.id, serviceVariantId: catalog.variant.id, serviceName: "Annual accounts", serviceCadence: "ANNUALLY" as const, startDate: new Date("2026-01-01T00:00:00Z"), status: "ACTIVE" as const };
    await db.clientService.create({ data: { ...base, companyId: alder.id, familyName: "ZZ UX TEST Other family" } });
    const wanted = await db.clientService.create({ data: { ...base, companyId: birch.id, familyName: catalog.family.name } });

    const roster = await getServicesRoster(ctx, { family: catalog.family.name, limit: 1 });

    expect(roster.serviceRows.map((row) => row.id)).toEqual([wanted.id]);
    expect(roster.totalCompanies).toBe(1);
  });

  it("accepts the All status", async () => {
    const ws = await makeWorkspace("roster-all");
    const role = await makeRole(ws.id, [["services", "READ"]]);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const roster = await getServicesRoster(personCtx(user.id, ws.id, role.id), { status: "all" });
    expect(roster.serviceRows).toEqual([]);
  });
});
