import { describe, expect, it } from "vitest";
import { previousTaskStatus } from "./previous-task-status";

type Entry = { before: unknown; after: unknown };
// A stand-in for the audit log: it returns the entries already in newest-first order, honouring take.
function fakeTx(entries: Entry[]) {
  return { auditLog: { findMany: async (args: { take?: number }) => entries.slice(0, args.take ?? entries.length) } } as never;
}

describe("previousTaskStatus", () => {
  it("is null when there is no history", async () => {
    expect(await previousTaskStatus(fakeTx([]), "t1", "PAUSED")).toBeNull();
  });

  it("reads the before status of the entry that moved the task into its current status", async () => {
    const tx = fakeTx([{ before: { status: "IN_PROGRESS" }, after: { status: "PAUSED" } }]);
    expect(await previousTaskStatus(tx, "t1", "PAUSED")).toBe("IN_PROGRESS");
  });

  it("uses only the newest entry, even when older ones also ended in the current status", async () => {
    const tx = fakeTx([
      { before: { status: "NOT_STARTED" }, after: { status: "PAUSED" } },
      { before: { status: "PAUSED" }, after: { status: "IN_PROGRESS" } },
      { before: { status: "IN_PROGRESS" }, after: { status: "PAUSED" } },
      { before: { status: "PAUSED" }, after: { status: "IN_PROGRESS" } },
      { before: { status: "NOT_STARTED" }, after: { status: "IN_PROGRESS" } },
      { before: { status: "NOT_STARTED" }, after: { status: "PAUSED" } },
    ]);
    expect(await previousTaskStatus(tx, "t1", "PAUSED")).toBe("NOT_STARTED");
  });

  it("is null when the newest entry did not end in the current status", async () => {
    const tx = fakeTx([
      { before: { status: "PAUSED" }, after: { status: "IN_PROGRESS" } },
      { before: { status: "IN_PROGRESS" }, after: { status: "PAUSED" } },
    ]);
    expect(await previousTaskStatus(tx, "t1", "PAUSED")).toBeNull();
  });

  it("is null when the entry is garbled", async () => {
    expect(await previousTaskStatus(fakeTx([{ before: "x", after: { status: "PAUSED" } }]), "t1", "PAUSED")).toBeNull();
    expect(await previousTaskStatus(fakeTx([{ before: { status: "BOGUS" }, after: { status: "PAUSED" } }]), "t1", "PAUSED")).toBeNull();
    expect(await previousTaskStatus(fakeTx([{ before: null, after: null }]), "t1", "PAUSED")).toBeNull();
  });
});
