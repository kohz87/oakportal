import "./load-test-env";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { withAdvisoryLock } from "@/lib/jobs/with-advisory-lock";
import { syncMailbox } from "@/server/mailbox-sync/sync-mailbox";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { installFakeGraph } from "../helpers/fake-graph/install-fake-graph";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { deltaHandler } from "./helpers/delta-handler";
import { mailItem } from "./helpers/mail-item";
import { makeMailboxFixture } from "./helpers/make-mailbox-fixture";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Two workspaces with the same client address: each sync writes only its own workspace, and one workspace's lock does not hold up the other.
// The background job over several workspaces: one without a connector is skipped, one that throws does not stop the others.
const mocks = vi.hoisted(() => ({ ids: [] as string[], failFor: "" }));
vi.mock("@/lib/workspace/list-active-workspace-ids", () => ({ listActiveWorkspaceIds: async () => mocks.ids }));
vi.mock("@/server/mailbox-sync/sync-mailbox", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/mailbox-sync/sync-mailbox")>();
  return {
    syncMailbox: (ctx: Ctx, now?: Date) => {
      if (ctx.workspaceId === mocks.failFor) throw new Error("boom");
      return actual.syncMailbox(ctx, now);
    },
  };
});

import { mailboxSyncJob } from "@/lib/jobs/jobs/mailbox-sync";

const ids = { a: "", b: "", none: "" };
let ctxA: Ctx;
let ctxB: Ctx;
const DELTA = "/users/:mb/mailFolders/:f/messages/delta";
const ONE_MAIL = () =>
  deltaHandler({ inbox: { pages: [[mailItem("w1", { from: "info@zz-test.example" })]], delta: "d1" }, sentitems: { pages: [[]], delta: "s1" } });

async function member(workspaceId: string, name: string): Promise<Ctx> {
  const user = await makeUser({ name });
  const role = await makeRole(workspaceId, [["communication", "READ"], ["communication", "CREATE"]]);
  await makeMembership(user.id, workspaceId, role.id);
  return personCtx(user.id, workspaceId, role.id);
}

beforeAll(async () => {
  ids.a = (await makeWorkspace("mailbox-ws-a")).id;
  ids.b = (await makeWorkspace("mailbox-ws-b")).id;
  ids.none = (await makeWorkspace("mailbox-ws-none")).id;
  await makeMailboxFixture(ids.a);
  await makeMailboxFixture(ids.b);
  ctxA = await member(ids.a, "Mei Ling Tan");
  ctxB = await member(ids.b, "Wei Ting Ong");
});
beforeEach(async () => {
  clearTokenCache();
  mocks.ids = [];
  mocks.failFor = "";
  for (const id of [ids.a, ids.b]) {
    await db.mailboxMessageLink.deleteMany({ where: { workspaceId: id } });
    await db.communication.deleteMany({ where: { workspaceId: id } });
    await db.mailboxSyncState.deleteMany({ where: { workspaceId: id } });
  }
});
afterEach(() => expectAllScripted());
afterAll(async () => {
  for (const id of Object.values(ids)) await deleteTestWorkspace(db, id);
  await db.$disconnect();
});

const countIn = (workspaceId: string) => db.communication.count({ where: { workspaceId } });

describe("two workspaces", () => {
  it("writes only the syncing workspace, even when the other holds the same client address", async () => {
    installFakeGraph().on("GET", DELTA, ONE_MAIL());
    expect(await syncMailbox(ctxA)).toMatchObject({ ok: true, linked: 1 });
    expect(await countIn(ids.a)).toBe(1);
    expect(await countIn(ids.b)).toBe(0);
    expect(await db.mailboxSyncState.count({ where: { workspaceId: ids.b } })).toBe(0);
  });

  it("does not let one workspace's lock block the other", async () => {
    installFakeGraph().on("GET", DELTA, ONE_MAIL());
    const held = await withAdvisoryLock("mailbox-sync:" + ids.a, async () => ({ a: await syncMailbox(ctxA), b: await syncMailbox(ctxB) }));
    expect(held.ran && held.value.a).toEqual({ status: "already-running" });
    expect(held.ran && held.value.b).toMatchObject({ status: "done", ok: true, linked: 1 });
    expect(await countIn(ids.a)).toBe(0);
    expect(await countIn(ids.b)).toBe(1);
  });
});

describe("mailboxSyncJob", () => {
  it("skips a workspace with no connector, goes on after one that throws, and sums up in words", async () => {
    mocks.ids = [ids.none, ids.b, ids.a];
    mocks.failFor = ids.b;
    installFakeGraph().on("GET", DELTA, ONE_MAIL());
    expect(await mailboxSyncJob()).toBe("Finished with problems: Read 1 of 3 mailboxes, 1 emails added, 1 workspace failed");
    expect(await countIn(ids.a)).toBe(1);
    expect(await countIn(ids.b)).toBe(0);
    expect(await countIn(ids.none)).toBe(0);
  });
});
