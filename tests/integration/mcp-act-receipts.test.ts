import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { runAct } from "@/server/mcp/act/run-act";
import { runWithReceipt } from "@/server/mcp/act/run-with-receipt";
import type { McpToolHandler } from "@/server/mcp/mcp-tool-types";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";

let db: PrismaClient;
let workspaceId = "";
let ctx: Ctx;

const DIGEST = "digest-a";
const receipt = (key: string, tokenId = "token-a") => ({ tokenId, tool: "send_client_email", key });

beforeAll(async () => {
  db = await loadTestDb();
  ({ workspaceId } = await createTestWorkspace(db, "act-receipts"));
  ctx = { userId: null, workspaceId, roleId: null, actor: "agent", channel: "mcp", actorName: "Desk helper (agent)" };
});

afterAll(async () => {
  await deleteTestWorkspace(db, workspaceId);
  await db.$disconnect();
});

describe("runWithReceipt", () => {
  it("runs once for the same key and replays the stored value", async () => {
    let runs = 0;
    const run = async () => ({ sentTo: ++runs });
    const first = await runWithReceipt(ctx, receipt("key-once-0001"), DIGEST, run);
    const second = await runWithReceipt(ctx, receipt("key-once-0001"), DIGEST, run);
    expect(first).toEqual({ sentTo: 1 });
    expect(second).toEqual({ sentTo: 1 });
    expect(runs).toBe(1);
  });

  it("runs the call once when two arrive together; the other waits or gets the stored value", async () => {
    let runs = 0;
    const slow = async () => {
      runs += 1;
      await new Promise((resolve) => setTimeout(resolve, 150));
      return { ok: true };
    };
    const results = await Promise.allSettled([runWithReceipt(ctx, receipt("key-race-0001"), DIGEST, slow), runWithReceipt(ctx, receipt("key-race-0001"), DIGEST, slow)]);
    expect(runs).toBe(1);
    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === "rejected");
    expect(fulfilled.length).toBeGreaterThanOrEqual(1);
    for (const r of rejected) expect(r.reason).toBeInstanceOf(ConflictError);
  });

  it("stores a failure and replays it without running again", async () => {
    let runs = 0;
    const failing = async () => {
      runs += 1;
      throw new NotFoundError("Company not found.");
    };
    await expect(runWithReceipt(ctx, receipt("key-fail-0001"), DIGEST, failing)).rejects.toBeInstanceOf(NotFoundError);
    const again = runWithReceipt(ctx, receipt("key-fail-0001"), DIGEST, failing);
    await expect(again).rejects.toBeInstanceOf(ConflictError);
    await expect(again).rejects.toThrow("Company not found.");
    expect(runs).toBe(1);
  });

  it("runs again for the same key on another token", async () => {
    let runs = 0;
    const run = async () => ({ n: ++runs });
    await runWithReceipt(ctx, receipt("key-token-0001", "token-a"), DIGEST, run);
    await runWithReceipt(ctx, receipt("key-token-0001", "token-b"), DIGEST, run);
    expect(runs).toBe(2);
  });
});

describe("a key bound to its arguments", () => {
  it("refuses a repeat key with different arguments and does not run it", async () => {
    let runs = 0;
    const run = async () => ({ n: ++runs });
    await runWithReceipt(ctx, receipt("key-bind-0001"), "digest-one", run);
    await expect(runWithReceipt(ctx, receipt("key-bind-0001"), "digest-two", run)).rejects.toThrow(
      "This idempotency key was used for a different call. Use a new key.",
    );
    expect(runs).toBe(1);
  });
});

describe("runAct", () => {
  const tool = (seen: Ctx[]): McpToolHandler => ({
    name: "send_client_email",
    title: "t",
    description: "d",
    kind: "act",
    resource: "communication",
    inputShape: {},
    run: async (c) => {
      seen.push(c);
      return { n: seen.length };
    },
  });

  it("gives the tool a ctx with agentAct set to its name", async () => {
    const seen: Ctx[] = [];
    await runAct(ctx, tool(seen), {}, "token-a");
    expect(seen[0]?.agentAct).toBe("send_client_email");
  });

  it("does not dedupe when there is no key", async () => {
    const seen: Ctx[] = [];
    await runAct(ctx, tool(seen), {}, "token-a");
    await runAct(ctx, tool(seen), {}, "token-a");
    expect(seen).toHaveLength(2);
  });

  it("dedupes on a key and refuses a malformed key before anything runs", async () => {
    const seen: Ctx[] = [];
    await runAct(ctx, tool(seen), { idempotencyKey: "act-key-0001" }, "token-a");
    await runAct(ctx, tool(seen), { idempotencyKey: "act-key-0001" }, "token-a");
    expect(seen).toHaveLength(1);
    await expect(runAct(ctx, tool(seen), { idempotencyKey: "short" }, "token-a")).rejects.toThrow();
    expect(seen).toHaveLength(1);
  });

  it("refuses the same key for different arguments, and ignores the order of the arguments", async () => {
    const seen: Ctx[] = [];
    await runAct(ctx, tool(seen), { idempotencyKey: "act-key-0002", a: 1, b: { x: 1, y: 2 } }, "token-a");
    await runAct(ctx, tool(seen), { idempotencyKey: "act-key-0002", b: { y: 2, x: 1 }, a: 1 }, "token-a");
    expect(seen).toHaveLength(1);
    await expect(runAct(ctx, tool(seen), { idempotencyKey: "act-key-0002", a: 2, b: { x: 1, y: 2 } }, "token-a")).rejects.toThrow("different call");
    expect(seen).toHaveLength(1);
  });
});
