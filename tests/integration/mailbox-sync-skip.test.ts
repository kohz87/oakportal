import "./load-test-env";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { mailboxStatusText } from "@/app/(staff)/communication/_lib/mailbox-status-text";
import { FORBIDDEN_TEXT } from "@/server/mailbox-sync/mailbox-sync-constants";
import { mailboxSyncMessage } from "@/server/mailbox-sync/mailbox-sync-message";
import { readMailboxStatus } from "@/server/mailbox-sync/read-mailbox-status";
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

// A message that cannot be stored because of its own values (too long: Prisma's P2000) is skipped and counted, so the round moves on and saves
// its place, and the status line says how many emails were left out. Any other error is not skipped (see mailbox-sync-retry.test.ts).
const mocks = vi.hoisted(() => ({ attempts: [] as string[] }));
vi.mock("@/server/mailbox-sync/store-mail-message", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/mailbox-sync/store-mail-message")>();
  return {
    storeMailMessage: (...args: Parameters<typeof actual.storeMailMessage>) => {
      if (args[2].internetMessageId.includes("bad")) {
        mocks.attempts.push(args[2].internetMessageId);
        throw Object.assign(new Error("value too long for the column"), { code: "P2000" });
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

describe("a message that cannot be stored because of its own values", () => {
  it("is skipped and counted, the rest of the page is stored, the place is saved and the status line says so", async () => {
    installFakeGraph().on("GET", DELTA, deltaHandler({
      inbox: { pages: [[mailItem("bad-1", { from: "info@zz-test.example" }), mailItem("good-1", { from: "info@zz-test.example" })]], delta: "d1" },
      sentitems: { pages: [[]], delta: "s1" },
    }));
    const result = await syncMailbox(ctx);
    expect(result).toMatchObject({ status: "done", ok: true, seen: 2, linked: 1 });
    expect(result.status === "done" && result.folders[0]?.skipped).toBe(1);
    expect(mocks.attempts).toHaveLength(1);
    expect((await db.communication.findMany({ where: { workspaceId: wsId } })).map((r) => r.externalMessageId)).toEqual(["<good-1@mail.example>"]);
    const state = await db.mailboxSyncState.findFirstOrThrow({ where: { workspaceId: wsId, folder: "inbox" } });
    expect(state.deltaLink).toContain("$deltatoken=d1");
    expect(state).toMatchObject({ lastStatus: "ok", lastError: "1 email could not be saved and was left out." });
    expect(mailboxSyncMessage(result)).toBe("Sync finished: 1 email added. 1 email could not be saved and was left out.");
    const status = await readMailboxStatus(ctx);
    expect(mailboxStatusText(status)).toContain("1 email added. 1 email could not be saved and was left out.");
  });
});

describe("the status line when one folder left emails out and the other failed", () => {
  it("shows the failure, not the note of the other folder", async () => {
    const connector = await db.connector.findFirstOrThrow({ where: { workspaceId: wsId } });
    const base = { workspaceId: wsId, connectorId: connector.id, lastSyncedAt: new Date() };
    await db.mailboxSyncState.create({ data: { ...base, folder: "inbox", lastStatus: "ok", lastError: "1 email could not be saved and was left out." } });
    await db.mailboxSyncState.create({ data: { ...base, folder: "sentitems", lastStatus: "failed", lastError: FORBIDDEN_TEXT } });
    const text = mailboxStatusText(await readMailboxStatus(ctx));
    expect(text).toContain(FORBIDDEN_TEXT);
    expect(text).not.toContain("left out");
    expect(text).not.toContain("It will try again");
  });
});
