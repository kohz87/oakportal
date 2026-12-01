import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { canonicalText } from "@/server/contacts/canonical-text";
import { listCompanies } from "@/server/companies/list-companies";
import { listContacts } from "@/server/contacts/list-contacts";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: [string, "READ"][] = [["companies", "READ"], ["contacts", "READ"]];

describe("list sorting", () => {
  it("companies: the default order ignores capitals and a column sort covers the whole list across pages", async () => {
    const user = await makeVaultUser("sort-co", GRANTS as never);
    await db.company.createMany({
      data: [
        { workspaceId: user.workspaceId, uen: "2020100A", name: "AI Labs Pte. Ltd.", stage: "ACTIVE" as const },
        { workspaceId: user.workspaceId, uen: "2020101B", name: "abzon Holdings", stage: "PROSPECT" as const },
        { workspaceId: user.workspaceId, uen: "2020102C", name: "Zeta Trading", stage: "ONBOARDING" as const },
      ],
    });
    const byName = await listCompanies(user.ctx, {});
    expect(byName.rows.map((row) => row.name)).toEqual(["abzon Holdings", "AI Labs Pte. Ltd.", "Kopi Lane Holdings Pte. Ltd.", "Zeta Trading"]);

    const byNameDesc = await listCompanies(user.ctx, { sort: { key: "name", dir: "desc" } });
    expect(byNameDesc.rows[0]?.name).toBe("Zeta Trading");

    // Sorted on the words shown (Active, Onboarding, Prospect...), then cut into pages.
    // Sorted on the words shown (Active, Onboarding, Prospect...), ties by name, then cut into pages.
    const everyRow = await listCompanies(user.ctx, { sort: { key: "stage", dir: "asc" } });
    expect(everyRow.rows.map((row) => row.name)).toEqual(["AI Labs Pte. Ltd.", "Zeta Trading", "abzon Holdings", "Kopi Lane Holdings Pte. Ltd."]);
    const first = await listCompanies(user.ctx, { sort: { key: "stage", dir: "asc" }, limit: 3, page: 1 });
    const second = await listCompanies(user.ctx, { sort: { key: "stage", dir: "asc" }, limit: 3, page: 2 });
    expect(first.total).toBe(4);
    expect([...first.rows, ...second.rows].map((row) => row.name)).toEqual(everyRow.rows.map((row) => row.name));
    // By name the page is cut after ordering too.
    const namePage = await listCompanies(user.ctx, { limit: 2, page: 2 });
    expect(namePage.rows.map((row) => row.name)).toEqual(["Kopi Lane Holdings Pte. Ltd.", "Zeta Trading"]);
  });

  it("companies: an unknown sort column is refused", async () => {
    const user = await makeVaultUser("sort-co2", GRANTS as never);
    await expect(listCompanies(user.ctx, { sort: { key: "password", dir: "asc" } })).rejects.toThrow();
  });

  it("contacts: the ID mask shows without loading the encrypted number", async () => {
    const user = await makeVaultUser("sort-mask", GRANTS as never);
    await db.contact.createMany({
      data: [
        { workspaceId: user.workspaceId, fullName: "Has Id", canonicalName: "has id", contactType: "INDIVIDUAL" as const, idNumberEncrypted: "x", idNumberPrefix: "S", idNumberLast4: "421D" },
        { workspaceId: user.workspaceId, fullName: "No Id", canonicalName: "no id", contactType: "INDIVIDUAL" as const },
      ],
    });
    for (const sort of [undefined, { key: "fullName" as const, dir: "asc" as const }]) {
      const rows = await listContacts(user.ctx, { sort });
      expect(rows.find((row) => row.fullName === "Has Id")?.idNumberMasked).toBe("S••••421D");
      expect(rows.find((row) => row.fullName === "No Id")?.idNumberMasked).toBeNull();
      expect(JSON.stringify(rows)).not.toContain('"x"');
    }
  });

  it("contacts: names order without regard to capitals, and the type column sorts", async () => {
    const user = await makeVaultUser("sort-ct", GRANTS as never);
    const row = (name: string, type: "INDIVIDUAL" | "CORPORATE") => ({
      workspaceId: user.workspaceId,
      fullName: name,
      canonicalName: canonicalText(name),
      contactType: type,
    });
    await db.contact.createMany({ data: [row("Zoe Lim", "INDIVIDUAL"), row("aaron Ng", "CORPORATE"), row("Abel Tan", "INDIVIDUAL")] });
    const byName = await listContacts(user.ctx, {});
    expect(byName.map((contact) => contact.fullName)).toEqual(["Abel Tan", "aaron Ng", "Zoe Lim"].sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })));
    const byType = await listContacts(user.ctx, { sort: { key: "contactType", dir: "asc" } });
    expect(byType[0]?.contactType).toBe("CORPORATE");
    // The default order is the database's, cut into pages there.
    const defaultPage = await listContacts(user.ctx, { limit: 2, page: 2 });
    expect(defaultPage.map((contact) => contact.fullName)).toEqual(["Zoe Lim"]);
    const paged = await listContacts(user.ctx, { sort: { key: "fullName", dir: "desc" }, limit: 2, page: 2 });
    expect(paged.map((contact) => contact.fullName)).toHaveLength(1);
  });
});
