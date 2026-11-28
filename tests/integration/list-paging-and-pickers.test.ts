import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { canonicalText } from "@/server/contacts/canonical-text";
import { countListedContacts } from "@/server/contacts/count-listed-contacts";
import { listCompanies } from "@/server/companies/list-companies";
import { listContacts } from "@/server/contacts/list-contacts";
import { listCompanyOptions } from "@/server/companies/list-company-options";
import { listVaultContactOptions } from "@/server/vault/list-vault-contact-options";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { makeVaultUser } from "./helpers/make-vault-user";

const GRANTS: [string, "READ"][] = [["companies", "READ"], ["contacts", "READ"], ["vault", "READ"]];

describe("list paging and pickers", () => {
  it("companies: page 2 returns the next rows and total stays whole", async () => {
    const user = await makeVaultUser("page-co", GRANTS as never);
    await db.company.createMany({
      data: Array.from({ length: 5 }, (_, i) => ({ workspaceId: user.workspaceId, uen: "2020000" + i + "Z", name: "Harbourline Logistics " + i })),
    });
    const first = await listCompanies(user.ctx, { limit: 3, page: 1 });
    const second = await listCompanies(user.ctx, { limit: 3, page: 2 });
    expect(first.total).toBe(6);
    expect(first.rows).toHaveLength(3);
    expect(second.rows).toHaveLength(3);
    expect(new Set([...first.rows, ...second.rows].map((r) => r.id)).size).toBe(6);
  });

  it("contacts: page 2 differs from page 1 and the matching count follows the search", async () => {
    const user = await makeVaultUser("page-ct", GRANTS as never);
    await db.contact.createMany({
      data: Array.from({ length: 5 }, (_, i) => ({
        workspaceId: user.workspaceId,
        fullName: "Mei Ling Tan " + i,
        canonicalName: canonicalText("Mei Ling Tan " + i),
        contactType: "INDIVIDUAL" as const,
      })),
    });
    const first = await listContacts(user.ctx, { limit: 2, page: 1 });
    const third = await listContacts(user.ctx, { limit: 2, page: 3 });
    expect(first.map((r) => r.fullName)).toEqual(["Mei Ling Tan 0", "Mei Ling Tan 1"]);
    expect(third.map((r) => r.fullName)).toEqual(["Mei Ling Tan 4"]);
    expect(await countListedContacts(user.ctx, {})).toBe(5);
    expect(await countListedContacts(user.ctx, { search: "Tan 3" })).toBe(1);
  });

  it("vault documents accept a page", async () => {
    const user = await makeVaultUser("page-vd", GRANTS as never);
    const list = await listVaultDocuments(user.ctx, { limit: 5, page: 2 });
    expect(list.rows).toEqual([]);
  });

  it("vault contact picker leaves out merged-away contacts and finds names past the first 200", async () => {
    const user = await makeVaultUser("pick-ct", GRANTS as never);
    const row = (name: string, deleted = false) => ({
      workspaceId: user.workspaceId,
      fullName: name,
      canonicalName: canonicalText(name),
      contactType: "INDIVIDUAL" as const,
      deletedAt: deleted ? new Date() : null,
    });
    await db.contact.createMany({
      data: [
        ...Array.from({ length: 205 }, (_, i) => row("Aaron Filler " + String(i).padStart(3, "0"))),
        row("Zenith Merged Away", true),
        row("Zenith Lim"),
      ],
    });
    const first = await listVaultContactOptions(user.ctx);
    expect(first).toHaveLength(200);
    expect(first.some((c) => c.fullName.includes("Merged Away"))).toBe(false);
    const found = await listVaultContactOptions(user.ctx, { q: "zenith" });
    expect(found.map((c) => c.fullName)).toEqual(["Zenith Lim"]);
  });

  it("the shared company picker always includes the chosen company, however far down the list it is", async () => {
    const user = await makeVaultUser("pick-co", GRANTS as never);
    await db.company.createMany({
      data: Array.from({ length: 30 }, (_, i) => ({ workspaceId: user.workspaceId, uen: "2021" + String(i).padStart(5, "0") + "A", name: "Aaron Filler " + String(i).padStart(3, "0") })),
    });
    const options = await listCompanyOptions(user.ctx, { includeIds: [user.company.id] });
    expect(options.map((o) => o.value)).toContain(user.company.id);
    expect((await listCompanyOptions(user.ctx, { search: "Kopi Lane" })).map((o) => o.value)).toEqual([user.company.id]);
  });
});
