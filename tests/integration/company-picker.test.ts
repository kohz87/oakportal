import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { getServicesRoster } from "@/server/client-services/get-services-roster";
import { COMPANY_CHOICE_LIMIT, listCompanyOptions } from "@/server/companies/list-company-options";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: [string, "READ"][] = [["companies", "READ"], ["services", "READ"]];

async function manyCompanies(workspaceId: string, count: number) {
  await db.company.createMany({
    data: Array.from({ length: count }, (_, i) => ({ workspaceId, uen: "2019" + String(i).padStart(5, "0") + "A", name: "Aaron Filler " + String(i).padStart(3, "0") })),
  });
}

describe("company picker options", () => {
  it("finds a company past the first page by typing, and lists only id and name", async () => {
    const user = await makeVaultUser("cpick-search", GRANTS as never);
    await manyCompanies(user.workspaceId, 60);
    await db.company.create({ data: { workspaceId: user.workspaceId, uen: "202099999Z", name: "Zenith Harbourline Pte. Ltd." } });
    const first = await listCompanyOptions(user.ctx);
    expect(first).toHaveLength(COMPANY_CHOICE_LIMIT);
    expect(first.some((o) => o.label.startsWith("Zenith"))).toBe(false);
    const found = await listCompanyOptions(user.ctx, { search: "zenith" });
    expect(found).toEqual([{ value: expect.any(String), label: "Zenith Harbourline Pte. Ltd." }]);
  });

  it("puts the chosen company first so its name always shows", async () => {
    const user = await makeVaultUser("cpick-chosen", GRANTS as never);
    await manyCompanies(user.workspaceId, 30);
    const zed = await db.company.create({ data: { workspaceId: user.workspaceId, uen: "202011111Z", name: "Zed Logistics" } });
    const options = await listCompanyOptions(user.ctx, { includeIds: [zed.id] });
    expect(options[0]).toEqual({ value: zed.id, label: "Zed Logistics" });
    expect(options.filter((o) => o.value === zed.id)).toHaveLength(1);
  });

  it("needs companies:read and skips deleted companies", async () => {
    const user = await makeVaultUser("cpick-perm", [["services", "READ"]] as never);
    await expect(listCompanyOptions(user.ctx)).rejects.toBeInstanceOf(PermissionError);
    const reader = await makeVaultUser("cpick-del", GRANTS as never);
    await db.company.update({ where: { id: reader.company.id }, data: { deletedAt: new Date() } });
    expect(await listCompanyOptions(reader.ctx, { includeIds: [reader.company.id] })).toEqual([]);
  });
});

describe("services roster paging", () => {
  it("pages the companies and reports the total, so the page can say it is cut", async () => {
    const user = await makeVaultUser("roster-page", GRANTS as never);
    await manyCompanies(user.workspaceId, 4);
    const first = await getServicesRoster(user.ctx, { limit: 2, page: 1 });
    const last = await getServicesRoster(user.ctx, { limit: 2, page: 3 });
    expect(first.totalCompanies).toBe(5);
    expect(first.rows).toHaveLength(2);
    expect(last.rows).toHaveLength(1);
  });
});
