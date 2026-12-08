import "./load-test-env";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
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

// A message that cannot be stored (made to fail here) is tried twice, then skipped, so the round moves on and saves its place.
const mocks = vi.hoisted(() => ({ attempts: [] as string[] }));
vi.mock("@/server/mailbox-sync/store-mail-message", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/mailbox-sync/store-mail-message")>();
  return {
    storeMailMessage: (...args: Parameters<typeof actual.storeMailMessage>) => {
      if (args[2].internetMessageId.includes("bad")) {
        mocks.attempts.push(args[2].internetMessageId);
        throw new Error("cannot be stored");
      }
      return actual.storeMailMessage(...args);
    },
  };
});

let wsId = "";
let ctx: Ctx;
const DELTA = "/users/:mb/mailFolders/:f/messages/delta";

beforeAll(async () => {
  const ws = await makeWorkspace("mailbox-skip");
  wsId = ws.id;
  await makeMailboxFixture(wsId);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(wsId, [["communication", "READ"], ["communication", "CREATE"]]);
  await makeMembership(user.id, wsId, role.id);
  ctx = personCtx(user.id, wsId, role.id);
});
beforeEach(async () => {
  clearTokenCache();
  mocks.attempts.length = 0;
  await db.mailboxMessageLink.deleteMany({ where: { workspaceId: wsId } });
  await db.communication.deleteMany({ where: { workspaceId: wsId } });
  await db.mailboxSyncState.deleteMany({ where: { workspaceId: wsId } });
});
afterEach(() => expectAllScripted());
afterAll(async () => {
  await deleteTestWorkspace(db, wsId);
  await db.$disconnect();
});

describe("a message that keeps failing", () => {
  it("is skipped after a second try, the rest of the page is stored and the place is saved", async () => {
    installFakeGraph().on("GET", DELTA, deltaHandler({
      inbox: { pages: [[mailItem("bad-1", { from: "info@zz-test.example" }), mailItem("good-1", { from: "info@zz-test.example" })]], delta: "d1" },
      sentitems: { pages: [[]], delta: "s1" },
    }));
    const result = await syncMailbox(ctx);
    expect(result).toMatchObject({ status: "done", ok: true, seen: 2, linked: 1 });
    expect(result.status === "done" && result.folders[0]?.skipped).toBe(1);
    expect(mocks.attempts).toHaveLength(2);
    expect((await db.communication.findMany({ where: { workspaceId: wsId } })).map((r) => r.externalMessageId)).toEqual(["<good-1@mail.example>"]);
    expect((await db.mailboxSyncState.findFirstOrThrow({ where: { workspaceId: wsId, folder: "inbox" } })).deltaLink).toContain("$deltatoken=d1");
  });
});
