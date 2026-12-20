import { describe, expect, it } from "vitest";
import { lockSubmissionMeta } from "./lock-submission-meta";

function fakeTx(metadata: unknown, found = true) {
  const calls: { sql: string; written?: unknown; where?: unknown }[] = [];
  const tx = {
    $queryRaw: async (query: { sql: string }) => {
      calls.push({ sql: query.sql });
      return found ? [{ metadata }] : [];
    },
    formSubmission: {
      updateMany: async (args: { where: unknown; data: { metadata: unknown } }) => {
        calls.push({ sql: "update", written: args.data.metadata, where: args.where });
        return { count: 1 };
      },
    },
  };
  return { tx: tx as unknown as Parameters<typeof lockSubmissionMeta>[0], calls };
}

describe("lockSubmissionMeta", () => {
  it("reads the row under a lock, then writes the changed keys and keeps every other key", async () => {
    const { tx, calls } = fakeTx({ userAgent: "A", responseTags: ["x"], aiReview: { status: "completed" } });
    const out = await lockSubmissionMeta(tx, "w1", "s1", (meta) => ({ responseTags: [...(meta.responseTags as string[]), "y"] }));
    expect(calls[0]!.sql).toContain("FOR UPDATE");
    expect(out).toEqual({ userAgent: "A", responseTags: ["x", "y"], aiReview: { status: "completed" } });
    expect(calls[1]!.written).toEqual(out);
    expect(calls[1]!.where).toEqual({ id: "s1", workspaceId: "w1" });
  });

  it("removes a key the change returns as undefined", async () => {
    const { tx } = fakeTx({ reviewedAt: "2026-12-01", userAgent: "A" });
    expect(await lockSubmissionMeta(tx, "w1", "s1", () => ({ reviewedAt: undefined }))).toEqual({ userAgent: "A" });
  });

  it("does not let the change edit the stored value in place", async () => {
    const stored = { nested: { a: 1 } };
    const { tx } = fakeTx(stored);
    await lockSubmissionMeta(tx, "w1", "s1", (meta) => {
      (meta.nested as { a: number }).a = 2;
      return {};
    });
    expect(stored.nested.a).toBe(1);
  });

  it.each([null, "junk", []])("treats stored metadata %j as empty", async (stored) => {
    const { tx } = fakeTx(stored);
    expect(await lockSubmissionMeta(tx, "w1", "s1", () => ({ a: 1 }))).toEqual({ a: 1 });
  });

  it("writes nothing and returns null when the response is not in this workspace", async () => {
    const { tx, calls } = fakeTx({}, false);
    expect(await lockSubmissionMeta(tx, "w1", "s1", () => ({ a: 1 }))).toBeNull();
    expect(calls).toHaveLength(1);
  });
});
