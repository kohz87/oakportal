import { describe, expect, it } from "vitest";
import { lockResponseLink } from "./lock-response-link";

// A response deleted between the first read and the lock must not be linked (NF13).
describe("lockResponseLink", () => {
  it("locks only a live response of this workspace", async () => {
    let sql = "";
    const tx = { $queryRaw: async (query: { sql: string }) => ((sql = query.sql), []) };
    expect(await lockResponseLink(tx as never, "ws1", "s1")).toBeNull();
    expect(sql).toContain('"deletedAt" IS NULL');
    expect(sql).toContain('"workspaceId" =');
    expect(sql).toContain("FOR UPDATE");
  });
});
