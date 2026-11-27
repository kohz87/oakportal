import "./load-test-env";
import { describe, expect, it } from "vitest";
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

  it("accepts the All status", async () => {
    const ws = await makeWorkspace("roster-all");
    const role = await makeRole(ws.id, [["services", "READ"]]);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const roster = await getServicesRoster(personCtx(user.id, ws.id, role.id), { status: "all" });
    expect(roster.serviceRows).toEqual([]);
  });
});
