import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { pageSortedServiceIds } from "@/app/(staff)/services/_lib/page-sorted-service-ids";
import { countGeneratedDocuments } from "@/server/generation/count-generated-documents";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { countListedContacts } from "@/server/contacts/count-listed-contacts";
import { listContacts } from "@/server/contacts/list-contacts";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { getServicesRoster } from "@/server/client-services/get-services-roster";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { seedTwoCompanyLists } from "./helpers/seed-two-company-lists";

let seeded: Awaited<ReturnType<typeof seedTwoCompanyLists>>;

beforeAll(async () => {
  seeded = await seedTwoCompanyLists("list-scope");
});

afterAll(async () => {
  if (seeded) await deleteTestWorkspace(db, seeded.workspaceId);
});

describe("e-signing list follows a company scope", () => {
  it("lists only the scoped company's envelopes and counts them", async () => {
    const { ctx, a } = seeded;
    const scoped = await listEnvelopes(ctx, { companyId: a.id });
    expect(scoped.rows.map((row) => row.title)).toEqual(["Envelope A"]);
    expect(scoped.total).toBe(1);
    expect(scoped.counts.all).toBe(1);
  });

  it("lists every envelope without a company scope", async () => {
    const all = await listEnvelopes(seeded.ctx, {});
    expect(all.total).toBe(3);
    expect(all.counts.all).toBe(3);
  });
});

describe("services roster follows a company scope", () => {
  it("returns only the scoped company's services and counts", async () => {
    const { ctx, a } = seeded;
    const roster = await getServicesRoster(ctx, { companyId: a.id });
    expect(roster.serviceRows.map((row) => row.serviceName).sort()).toEqual(["Service A"]);
    expect(roster.rows.map((row) => row.companyId)).toEqual([a.id]);
    expect(roster.totalCompanies).toBe(1);
    expect(roster.statusCounts.active).toBe(1);
  });

  it("returns both companies' services without a company scope", async () => {
    const roster = await getServicesRoster(seeded.ctx, {});
    expect(roster.serviceRows.map((row) => row.serviceName).sort()).toEqual(["Service A", "Service B"]);
    expect(roster.statusCounts.active).toBe(2);
  });

  it("applies the company scope to every status, not only Active", async () => {
    const roster = await getServicesRoster(seeded.ctx, { status: "all", companyId: seeded.b.id });
    expect(roster.serviceRows.map((row) => row.serviceName)).toEqual(["Service B"]);
    expect(roster.totalCompanies).toBe(1);
  });
});

describe("services sorted path follows a company scope", () => {
  it("pages only the scoped company's services when sorted by service", async () => {
    const { ctx, a } = seeded;
    const scoped = await pageSortedServiceIds(ctx, {}, { key: "service", dir: "asc" }, 1, 10, a.id);
    expect(scoped.total).toBe(1);
    const services = await db.clientService.findMany({ where: { companyId: a.id }, select: { id: true } });
    expect(scoped.ids).toEqual(services.map((row) => row.id));
  });

  it("pages every company's services without a company scope", async () => {
    const all = await pageSortedServiceIds(seeded.ctx, {}, { key: "service", dir: "asc" }, 1, 10);
    expect(all.total).toBe(2);
  });
});

describe("contacts list follows a company scope", () => {
  it("lists and counts only the scoped company's contacts", async () => {
    const { ctx, a } = seeded;
    const rows = await listContacts(ctx, { companyId: a.id });
    expect(rows.map((row) => row.fullName).sort()).toEqual(["Contact A"]);
    expect(await countListedContacts(ctx, { companyId: a.id })).toBe(1);
  });

  it("lists every contact without a company scope", async () => {
    const { ctx } = seeded;
    expect(await countListedContacts(ctx, {})).toBe(3);
    expect(await listContacts(ctx, {})).toHaveLength(3);
  });

  it("keeps the search inside the scoped company", async () => {
    const { ctx, a } = seeded;
    expect(await listContacts(ctx, { companyId: a.id, search: "Contact B" })).toEqual([]);
    expect(await countListedContacts(ctx, { companyId: a.id, search: "Contact B" })).toBe(0);
  });

  // Last of the contacts cases: it adds a contact, so the counts above must not depend on it.
  it("does not list a contact whose link to the company was removed", async () => {
    const { ctx, a, workspaceId } = seeded;
    const gone = await db.contact.create({ data: { workspaceId, fullName: "Contact gone", canonicalName: "contact gone" } });
    await db.companyContact.create({ data: { workspaceId, companyId: a.id, contactId: gone.id, relationship: "Director", deletedAt: new Date() } });
    const rows = await listContacts(ctx, { companyId: a.id });
    expect(rows.map((row) => row.fullName)).not.toContain("Contact gone");
    expect(await countListedContacts(ctx, { companyId: a.id })).toBe(1);
  });
});

describe("generated documents list follows a company scope", () => {
  it("lists and counts only the scoped company's documents", async () => {
    const { ctx, a } = seeded;
    const rows = await listGeneratedDocuments(ctx, { companyId: a.id });
    expect(rows.map((row) => row.title)).toEqual(["Document A"]);
    expect(await countGeneratedDocuments(ctx, undefined, a.id)).toEqual({ all: 1, DRAFT: 1, FINALIZED: 0, ARCHIVED: 0 });
  });

  it("lists every document without a company scope", async () => {
    const { ctx } = seeded;
    expect(await listGeneratedDocuments(ctx, {})).toHaveLength(3);
    expect((await countGeneratedDocuments(ctx)).all).toBe(3);
  });

  it("keeps the search inside the scoped company", async () => {
    const rows = await listGeneratedDocuments(seeded.ctx, { companyId: seeded.a.id, q: "Document" });
    expect(rows.map((row) => row.title)).toEqual(["Document A"]);
  });
});
