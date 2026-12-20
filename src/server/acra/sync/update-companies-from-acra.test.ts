import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  companies: vi.fn(),
  records: vi.fn(),
  transaction: vi.fn(),
  reconcile: vi.fn(),
  audit: vi.fn(),
  warn: vi.fn(),
}));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: async () => undefined }));
vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => ({ company: { findMany: mocks.companies }, acraEntity: { findMany: mocks.records }, $transaction: mocks.transaction }),
}));
vi.mock("@/lib/audit/write-audit", () => ({ writeAudit: mocks.audit }));
vi.mock("@/lib/log/logger", () => ({ logger: { warn: mocks.warn, info: vi.fn(), error: vi.fn() } }));
vi.mock("@/server/client-services/trigger-deadline-reconcile", () => ({ triggerDeadlineReconcile: mocks.reconcile }));

import { updateCompaniesFromAcra } from "./update-companies-from-acra";

const ctx = { workspaceId: "ws-1" } as never;
const company = (id: string, uen: string) => ({ id, name: "ZZ UX TEST " + id, uen, lastArFiledDate: null, accountsDueDate: null });
const record = (uen: string) => ({ uen, accountDueDate: "2027-12-31", annualReturnDate: "2026-06-30" });

// A transaction whose locked company read shows the dates before the update; every update changes its field.
function movingTransaction() {
  return async (run: (tx: unknown) => Promise<boolean>) => {
    const tx = { $queryRaw: vi.fn(async () => [{ lastArFiledDate: null, accountsDueDate: null }]), company: { updateMany: vi.fn(async () => ({ count: 1 })) } };
    return run(tx);
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.companies.mockResolvedValue([company("c1", "2020000001A"), company("c2", "2020000002B"), company("c3", "2020000003C")]);
  mocks.records.mockResolvedValue([record("2020000001A"), record("2020000002B"), record("2020000003C")]);
});

// Regression: one company throwing skipped all the rest, and nothing retried them.
describe("updateCompaniesFromAcra", () => {
  it("carries on after one company fails, logs it, and counts only the ones that changed", async () => {
    const moving = movingTransaction();
    mocks.transaction.mockImplementationOnce(moving).mockRejectedValueOnce(new Error("deadlock detected")).mockImplementationOnce(moving);

    expect(await updateCompaniesFromAcra(ctx)).toBe(2);

    expect(mocks.reconcile).toHaveBeenCalledTimes(2);
    expect(mocks.warn).toHaveBeenCalledWith("ACRA sync could not update a company", expect.objectContaining({ companyId: "c2", error: "deadlock detected" }));
  });

  it("makes the date test part of each update, so a later date entered meanwhile is not overwritten", async () => {
    const calls: unknown[] = [];
    mocks.companies.mockResolvedValue([company("c1", "2020000001A")]);
    mocks.transaction.mockImplementation(async (run: (tx: unknown) => Promise<boolean>) => {
      const later = { lastArFiledDate: new Date("2026-11-20T00:00:00Z"), accountsDueDate: new Date("2028-01-01T00:00:00Z") };
      return run({
        $queryRaw: vi.fn(async () => [later]),
        company: {
          updateMany: vi.fn(async (args: unknown) => {
            calls.push(args);
            return { count: 0 };
          }),
        },
      });
    });

    expect(await updateCompaniesFromAcra(ctx)).toBe(0);

    expect(calls).toHaveLength(2);
    for (const call of calls as { where: { OR: unknown[] } }[]) expect(call.where.OR).toHaveLength(2);
    expect(mocks.audit).not.toHaveBeenCalled();
    expect(mocks.reconcile).not.toHaveBeenCalled();
  });

  // Regression: the audit entry compared two reads of the company, so a person's later date saved in between was credited to ACRA.
  it("records only the fields the update really changed", async () => {
    mocks.companies.mockResolvedValue([company("c1", "2020000001A")]);
    const person = new Date("2026-11-20T00:00:00Z");
    mocks.transaction.mockImplementation(async (run: (tx: unknown) => Promise<boolean>) =>
      run({
        $queryRaw: vi.fn(async () => [{ lastArFiledDate: person, accountsDueDate: null }]),
        company: {
          updateMany: vi.fn(async (args: { data: Record<string, Date> }) => ({ count: "accountsDueDate" in args.data ? 1 : 0 })),
        },
      }),
    );
    expect(await updateCompaniesFromAcra(ctx)).toBe(1);
    const entry = mocks.audit.mock.calls[0]![2] as { before: Record<string, unknown>; after: Record<string, unknown> };
    expect(Object.keys(entry.before)).toEqual(["accountsDueDate"]);
    expect(Object.keys(entry.after)).toEqual(["accountsDueDate"]);
    expect(new Date(entry.after.accountsDueDate as Date).toISOString()).toBe("2027-12-31T00:00:00.000Z");
  });

  // Regression: "before" was read without a lock. The read is now the first statement of the transaction, and it is the one the audit entry uses.
  it("reads the dates under the row lock before any update, and records them as 'before'", async () => {
    mocks.companies.mockResolvedValue([company("c1", "2020000001A")]);
    const order: string[] = [];
    const earlier = new Date("2026-01-15T00:00:00Z");
    mocks.transaction.mockImplementation(async (run: (tx: unknown) => Promise<boolean>) =>
      run({
        $queryRaw: vi.fn(async (query: { sql: string }) => {
          order.push(query.sql.includes("FOR UPDATE") ? "lock" : "other read");
          return [{ lastArFiledDate: earlier, accountsDueDate: null }];
        }),
        company: {
          updateMany: vi.fn(async (args: { where: { deletedAt: null } }) => {
            order.push(args.where.deletedAt === null ? "update live" : "update");
            return { count: 1 };
          }),
        },
      }),
    );

    expect(await updateCompaniesFromAcra(ctx)).toBe(1);

    expect(order).toEqual(["lock", "update live", "update live"]);
    const entry = mocks.audit.mock.calls[0]![2] as { before: Record<string, unknown> };
    expect(new Date(entry.before.lastArFiledDate as Date).toISOString()).toBe(earlier.toISOString());
  });

  it("changes nothing for a company that is gone by the time it is locked", async () => {
    mocks.companies.mockResolvedValue([company("c1", "2020000001A")]);
    mocks.transaction.mockImplementation(async (run: (tx: unknown) => Promise<boolean>) => run({ $queryRaw: vi.fn(async () => []), company: { updateMany: vi.fn() } }));
    expect(await updateCompaniesFromAcra(ctx)).toBe(0);
    expect(mocks.audit).not.toHaveBeenCalled();
  });

  it("calls the beat before the first company and every 25 after, and lets a lost lock stop the run", async () => {
    mocks.companies.mockResolvedValue(Array.from({ length: 51 }, (_, i) => company("c" + i, "20200000" + String(i).padStart(2, "0") + "A")));
    mocks.records.mockResolvedValue([]);
    const beat = vi.fn(async () => undefined);
    await updateCompaniesFromAcra(ctx, beat);
    expect(beat).toHaveBeenCalledTimes(3);

    const lost = new Error("lock lost");
    await expect(updateCompaniesFromAcra(ctx, async () => { throw lost; })).rejects.toBe(lost);
  });
});
