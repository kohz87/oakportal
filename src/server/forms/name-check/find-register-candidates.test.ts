import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const mocks = vi.hoisted(() => ({ executeRaw: vi.fn(), queryRaw: vi.fn() }));
vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => ({
    $transaction: async (run: (tx: unknown) => unknown) => run({ $executeRaw: mocks.executeRaw, $queryRaw: mocks.queryRaw }),
  }),
}));

import { findRegisterCandidates } from "./find-register-candidates";

const ctx = { userId: null, workspaceId: "ws-test", roleId: null, actor: "person", channel: "client-link", linkId: "form-test" } as unknown as Ctx;
const rowOf = (uen: string) => ({ uen, entityName: "ZZ UX TEST " + uen, entityStatus: "Live Company", entityType: "Local Company" });

describe("findRegisterCandidates", () => {
  beforeEach(() => {
    mocks.executeRaw.mockReset().mockResolvedValue(0);
    mocks.queryRaw.mockReset().mockResolvedValue([]);
  });

  it("sets a 3 second statement timeout for this transaction only, before the query", async () => {
    await findRegisterCandidates(ctx, "ZZUXTEST CONSULTING");
    const [strings, ...values] = mocks.executeRaw.mock.calls[0] as [TemplateStringsArray, ...unknown[]];
    expect(strings.join("?")).toContain("set_config('statement_timeout'");
    expect(strings.join("?")).toContain(", true)");
    expect(values).toEqual(["3000"]);
    expect(mocks.executeRaw.mock.invocationCallOrder[0]).toBeLessThan(mocks.queryRaw.mock.invocationCallOrder[0] ?? Infinity);
  });

  it("uses a shorter time when given one, and never more than 3 seconds", async () => {
    await findRegisterCandidates(ctx, "ZZUXTEST CONSULTING", 1200);
    await findRegisterCandidates(ctx, "ZZUXTEST CONSULTING", 90_000);
    expect(mocks.executeRaw.mock.calls.map((call) => call[1])).toEqual(["1200", "3000"]);
  });

  it("filters on this workspace, the register rule and the name pattern, in one query reading 501 rows", async () => {
    await findRegisterCandidates(ctx, "ZZUXTEST CONSULTING");
    const sql = mocks.queryRaw.mock.calls[0]?.[0] as { strings: string[]; values: unknown[] };
    expect(sql.strings.join("?")).toContain(`"workspaceId" = ?`);
    expect(sql.strings.join("?")).toContain("~");
    expect(sql.strings.join("?")).toContain("LIMIT");
    // Sorting on the plain column made the database walk the name index row by row, and one check in five timed out on a full register.
    expect(sql.strings.join("?")).toContain(`ORDER BY "entityName" || ''`);
    expect(sql.strings.join("?")).toContain(`strpos(?, left("entityName", 1)) = 0 AND upper("entityName") ~ ?`);
    expect(sql.values[0]).toBe("ws-test");
    expect(sql.values).toContain(501);
    expect(sql.values.some((value) => typeof value === "string" && value.startsWith("^(?:THE)?ZZUXTEST"))).toBe(true);
  });

  it("reads nothing for a name made only of ignored words", async () => {
    expect(await findRegisterCandidates(ctx, "Holdings Pte Ltd")).toEqual({ rows: [], truncated: false });
    expect(mocks.queryRaw).not.toHaveBeenCalled();
  });

  it("says the read was cut when more than 500 rows matched, and keeps only 500", async () => {
    mocks.queryRaw.mockResolvedValue(Array.from({ length: 501 }, (_, i) => rowOf("U" + i)));
    const result = await findRegisterCandidates(ctx, "ZZUXTEST CONSULTING");
    expect(result.truncated).toBe(true);
    expect(result.rows).toHaveLength(500);
  });

  it("is not cut when the rows fit", async () => {
    mocks.queryRaw.mockResolvedValue([rowOf("U1")]);
    expect(await findRegisterCandidates(ctx, "ZZUXTEST CONSULTING")).toEqual({ rows: [rowOf("U1")], truncated: false });
  });
});
