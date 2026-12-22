import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { createCompany } from "@/server/companies/create-company";
import { pageSortedServiceIds } from "@/app/(staff)/services/_lib/page-sorted-service-ids";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Regression: the default Services view paged companies, so companies with no active service filled the first page and left an empty table.
describe("the default Services page", () => {
  it("pages services only, and shows the last page for a page past the end", async () => {
    const ws = await makeWorkspace("svc-default-page");
    const role = await makeRole(ws.id, [["companies", "CREATE"], ["companies", "READ"], ["services", "READ"]]);
    const user = await makeUser({ name: "ZZ UX TEST User" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    await createCompany(ctx, { uen: "202699021K", name: "ZZ UX TEST Alder" });
    const birch = await createCompany(ctx, { uen: "202699022K", name: "ZZ UX TEST Birch" });
    const catalog = await makeServiceCatalog(ws.id);
    const wanted = await db.clientService.create({
      data: { workspaceId: ws.id, companyId: birch.id, serviceVariantId: catalog.variant.id, serviceName: "Annual accounts", familyName: catalog.family.name, serviceCadence: "ANNUALLY", startDate: new Date("2026-01-01T00:00:00Z"), status: "ACTIVE" },
    });

    expect(await pageSortedServiceIds(ctx, { status: "active" }, undefined, 1, 1)).toEqual({ ids: [wanted.id], total: 1 });
    expect(await pageSortedServiceIds(ctx, { status: "active" }, undefined, 9, 1)).toEqual({ ids: [wanted.id], total: 1 });
  });
});
