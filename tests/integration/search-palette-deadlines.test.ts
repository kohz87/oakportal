import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { assignServiceVariant } from "@/server/client-services/assign-service-variant";
import { generateServiceCycles } from "@/server/client-services/generate-service-cycles";
import { createCompany } from "@/server/companies/create-company";
import { searchPalette } from "@/server/shell/search-palette";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

vi.mock("@/lib/deadlines/compute-occurrence-dates", () => ({
  computeOccurrenceDates: vi.fn((input: { periodEnd: Date }) => [
    { key: "FILE", label: "File", dueDate: input.periodEnd, statutoryDueDate: input.periodEnd, milestones: [{ key: "FILE", label: "File", date: input.periodEnd }] },
  ]),
}));

const GRANTS: [string, PermissionAction][] = [
  ["companies", "CREATE"], ["companies", "READ"], ["services", "CREATE"], ["services", "READ"], ["deadlines", "CREATE"], ["deadlines", "READ"],
];

let workspaceId = "";

afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
});

describe("searchPalette deadlines", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("finds an open deadline by its rule name, with the company and due date on the second line, and only for a person who may read deadlines", async () => {
    const ws = await makeWorkspace("palette-deadlines");
    workspaceId = ws.id;
    const role = await makeRole(ws.id, GRANTS);
    const user = await makeUser({ name: "Mei Ling Tan" });
    await makeMembership(user.id, ws.id, role.id);
    const ctx = personCtx(user.id, ws.id, role.id);
    const company = await createCompany(ctx, { uen: "202699007K", name: "Harbourline Logistics" });
    const catalog = await makeServiceCatalog(ws.id);
    const assigned = await assignServiceVariant(ctx, { companyId: company.id, serviceVariantId: catalog.variant.id, startDate: "2026-01-01", parameterValues: { ya: 2026 } });
    await generateServiceCycles(ctx, { clientServiceId: (assigned as { service: { id: string } }).service.id });

    const found = await searchPalette(ctx, "annual ret");
    const deadlines = found.filter((item) => item.id.startsWith("deadline-"));
    expect(deadlines.length).toBeGreaterThan(0);
    expect(deadlines[0]).toMatchObject({ label: "Annual return", hint: "Deadline", href: expect.stringContaining("/deadlines?deadline=") });
    expect(deadlines[0]?.detail).toMatch(/^Harbourline Logistics · due \d{1,2} [A-Z][a-z]{2} \d{4}$/);

    const readerRole = await makeRole(ws.id, [["companies", "READ"]]);
    const reader = await makeUser({ name: "Reader" });
    await makeMembership(reader.id, ws.id, readerRole.id);
    const withoutAccess = await searchPalette(personCtx(reader.id, ws.id, readerRole.id), "annual ret");
    expect(withoutAccess.some((item) => item.id.startsWith("deadline-"))).toBe(false);
  });
});
