import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findMany: vi.fn(async () => []),
  count: vi.fn(async () => 7),
  hasPermission: vi.fn(async () => true),
  communicationIds: vi.fn(async (): Promise<string[] | null> => ["m1"]),
}));

vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ auditLog: { findMany: mocks.findMany, count: mocks.count } }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: mocks.hasPermission }));
vi.mock("./load-company-resource-ids", () => ({ loadCompanyResourceIds: async () => ({ documentIds: [], envelopeIds: [] }) }));
vi.mock("./load-company-communication-ids", () => ({ loadCompanyCommunicationIds: mocks.communicationIds }));

import { listAuditForCompany } from "./list-audit-for-company";
import { listCompanyHistory } from "./list-company-history";

const ctx = { workspaceId: "w1", userId: "u1" } as never;
const sourcesOf = () => {
  const where = (mocks.findMany.mock.calls[0] as unknown as [{ where: { AND: { OR: unknown[] }[] } }])[0].where;
  return where.AND[0].OR;
};

describe("a company's history includes its calls, meetings and notes", () => {
  beforeEach(() => mocks.findMany.mockClear());
  it("adds the entries of the logged ones, and those found by the company id kept in the entry (logged or removed ones)", async () => {
    await listCompanyHistory(ctx, { companyId: "co1" });
    const sources = sourcesOf();
    const action = { in: ["COMMUNICATION_LOGGED", "COMMUNICATION_UPDATED", "COMMUNICATION_REMOVED"] };
    expect(sources).toContainEqual({ resource: "communication", action, resourceId: { in: ["m1"] } });
    expect(sources).toContainEqual({
      resource: "communication",
      action,
      OR: [{ after: { path: ["companyId"], equals: "co1" } }, { before: { path: ["companyId"], equals: "co1" } }],
    });
  });
  it("leaves them out for someone who may not read communication", async () => {
    mocks.communicationIds.mockResolvedValueOnce(null);
    await listCompanyHistory(ctx, { companyId: "co1" });
    expect(JSON.stringify(sourcesOf())).not.toContain("communication");
  });
});

describe("a company's history total", () => {
  beforeEach(() => {
    mocks.findMany.mockClear();
    mocks.count.mockClear();
  });
  it("counts with the same filter as the rows, so the number of pages matches the list", async () => {
    const result = await listCompanyHistory(ctx, { companyId: "co1", kind: "docs", withTotal: true });
    const read = (mocks.findMany.mock.calls[0] as unknown as [{ where: unknown }])[0];
    expect(mocks.count).toHaveBeenCalledWith({ where: read.where });
    expect(result.total).toBe(7);
  });
  it("does not count for a reader of the rows only (the company Overview and Activity tabs)", async () => {
    await listAuditForCompany(ctx, { companyId: "co1", limit: 2 });
    expect(mocks.count).not.toHaveBeenCalled();
    expect(mocks.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 2 }));
  });
});
