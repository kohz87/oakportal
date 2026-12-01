import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { createCompany } from "@/server/companies/create-company";
import { getServicesRoster } from "@/server/client-services/get-services-roster";
import { pageSortedServiceIds } from "@/app/(staff)/services/_lib/page-sorted-service-ids";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// A column sort holds across pages: page 2 continues exactly where page 1 stopped, whichever company a service belongs to.
describe("Services column sort across pages", () => {
  it("pages the sorted services, and loads the full rows of just that page", async () => {
    const ws = await makeWorkspace("services-sorted");
    const role = await makeRole(ws.id, [["companies", "CREATE"], ["companies", "READ"], ["services", "READ"]]);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const catalog = await makeServiceCatalog(ws.id);
    // Service names run opposite to company names, so a company-order page would cut the sorted list in the wrong places.
    const names = ["Echo", "Delta", "Charlie", "bravo", "Alpha"];
    const companies = ["Aster Foods", "Birch Trading", "Cedar Labs", "Dune Freight", "Elm Studio"];
    for (let i = 0; i < names.length; i++) {
      const company = await createCompany(ctx, { uen: "20269930" + i + "K", name: companies[i]! });
      await db.clientService.create({
        data: { workspaceId: ws.id, companyId: company.id, serviceVariantId: catalog.variant.id, serviceName: names[i]!, familyName: catalog.family.name, serviceCadence: "ANNUALLY", startDate: new Date("2026-01-01T00:00:00Z"), status: "ACTIVE" },
      });
    }
    const sort = { key: "service", dir: "asc" as const };
    const search = {};
    const one = await pageSortedServiceIds(ctx, search, sort, 1, 2);
    const two = await pageSortedServiceIds(ctx, search, sort, 2, 2);
    const three = await pageSortedServiceIds(ctx, search, sort, 3, 2);
    expect(one.total).toBe(5);
    const nameOf = async (ids: string[]) => {
      const roster = await getServicesRoster(ctx, { serviceIds: ids });
      const byId = new Map(roster.serviceRows.map((row) => [row.id, row.serviceName]));
      return ids.map((id) => byId.get(id));
    };
    // Case-insensitive: "bravo" sits between Alpha and Charlie.
    expect(await nameOf(one.ids)).toEqual(["Alpha", "bravo"]);
    expect(await nameOf(two.ids)).toEqual(["Charlie", "Delta"]);
    expect(await nameOf(three.ids)).toEqual(["Echo"]);
    const desc = await pageSortedServiceIds(ctx, search, { key: "service", dir: "desc" }, 1, 2);
    expect(await nameOf(desc.ids)).toEqual(["Echo", "Delta"]);
    // The page's roster read holds only that page's services.
    expect((await getServicesRoster(ctx, { serviceIds: one.ids })).serviceRows).toHaveLength(2);
    expect((await getServicesRoster(ctx, { serviceIds: [] })).serviceRows).toHaveLength(0);
  });
});
