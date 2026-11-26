import { describe, expect, it } from "vitest";
import type { getScopedDb } from "@/lib/db/scoped";
import { readProposals } from "./read-score-proposals";

function row(id: string, status: string, createdAt: string) {
  return { id, status, createdAt: new Date(createdAt), companyId: null, resourceId: null, resource: "task", title: null, sourceName: "Score", changes: {} };
}

describe("readProposals", () => {
  it("reads pending and recent decided proposals newest first, each with its own query", async () => {
    const calls: { where: Record<string, unknown>; orderBy: unknown; take: number }[] = [];
    const scoped = {
      proposal: {
        findMany: async (args: { where: Record<string, unknown>; orderBy: unknown; take: number }) => {
          calls.push(args);
          return args.where.status === "PENDING"
            ? [row("p-new", "PENDING", "2026-11-25T10:00:00Z"), row("p-old", "PENDING", "2026-11-25T08:00:00Z")]
            : [row("p-done", "APPLIED", "2026-11-25T09:00:00Z")];
        },
      },
    } as unknown as ReturnType<typeof getScopedDb>;
    const result = await readProposals(scoped, new Date("2026-11-24T00:00:00Z"));
    expect(result.map((r) => r.id)).toEqual(["p-new", "p-done", "p-old"]);
    expect(calls).toHaveLength(2);
    for (const call of calls) expect(call.orderBy).toEqual([{ createdAt: "desc" }, { id: "desc" }]);
  });
});
