import "./load-test-env";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { syncMailbox } from "@/server/mailbox-sync/sync-mailbox";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { graphErrorReply } from "../helpers/fake-graph/graph-error-reply";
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

// A brief database error must not drop an email for good (it ends the round without saving the page's place, and the next run stores it),
// and a saved link that Graph refuses with a plain 400 or 404 leads to one fresh start.
const mocks = vi.hoisted(() => ({ failures: 0, attempts: 0 }));
vi.mock("@/server/mailbox-sync/store-mail-message", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/mailbox-sync/store-mail-message")>();
  return {
    storeMailMessage: (...args: Parameters<typeof actual.storeMailMessage>) => {
      if (args[2].internetMessageId.includes("flaky") && mocks.failures > 0) {
        mocks.failures--;
        mocks.attempts++;
        throw Object.assign(new Error("Timed out fetching a new connection from the pool"), { code: "P2024" });
      }
      return actual.storeMailMessage(...args);
    },
  };
});

let wsId = "";
let ctx: Ctx;
const DELTA = "/users/:mb/mailFolders/:f/messages/delta";
const rows = () => db.communication.findMany({ where: { workspaceId: wsId }, orderBy: { createdAt: "asc" } });
const stateOf = (folder: string) => db.mailboxSyncState.findFirstOrThrow({ where: { workspaceId: wsId, folder } });

beforeAll(async () => {
  const ws = await makeWorkspace("mailbox-retry");
  wsId = ws.id;
  await makeMailboxFixture(wsId);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(wsId, [["communication", "READ"], ["communication", "CREATE"]]);
  await makeMembership(user.id, wsId, role.id);
  ctx = personCtx(user.id, wsId, role.id);
});
beforeEach(async () => {
  clearTokenCache();
  mocks.failures = 0;
  mocks.attempts = 0;
  await db.mailboxMessageLink.deleteMany({ where: { workspaceId: wsId } });
  await db.communication.deleteMany({ where: { workspaceId: wsId } });
  await db.mailboxSyncState.deleteMany({ where: { workspaceId: wsId } });
});
afterEach(() => expectAllScripted());
afterAll(async () => {
  await deleteTestWorkspace(db, wsId);
  await db.$disconnect();
});

describe("a database error while storing a matched email", () => {
  it("ends the round without saving that page's place, then stores the email on the next run", async () => {
    const pages = [[mailItem("good-1", { from: "info@zz-test.example" })], [mailItem("flaky-1", { from: "info@zz-test.example" })]];
    const fake = installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { pages, delta: "d1" }, sentitems: { pages: [[]], delta: "s1" } }));
    mocks.failures = 2;
    const first = await syncMailbox(ctx);
    expect(first).toMatchObject({ status: "done", ok: false });
    expect(mocks.attempts).toBe(2);
    // The place stays at the start of the second page; nothing was skipped.
    const mid = await stateOf("inbox");
    expect(mid.deltaLink).toContain("$skiptoken=1");
    expect(mid.lastStatus).toBe("failed");
    expect((await rows()).map((r) => r.externalMessageId)).toEqual(["<good-1@mail.example>"]);
    expect(first.status === "done" && first.folders[0]?.skipped).toBe(0);

    const before = fake.calls("GET", DELTA).length;
    expect(await syncMailbox(ctx)).toMatchObject({ ok: true });
    expect(fake.calls("GET", DELTA)[before]?.query.get("$skiptoken")).toBe("1");
    expect((await rows()).map((r) => r.externalMessageId)).toEqual(["<good-1@mail.example>", "<flaky-1@mail.example>"]);
    expect((await stateOf("inbox")).deltaLink).toContain("$deltatoken=d1");
  });

  it("still stores the email when only the first try fails", async () => {
    installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { pages: [[mailItem("flaky-2", { from: "info@zz-test.example" })]], delta: "d1" }, sentitems: { pages: [[]], delta: "s1" } }));
    mocks.failures = 1;
    expect(await syncMailbox(ctx)).toMatchObject({ ok: true, linked: 1 });
    expect(await rows()).toHaveLength(1);
  });
});

describe("a saved link that Graph refuses without a sync-state code", () => {
  it.each([404, 400])("starts again once from the look-back window on a %s, without doubling rows", async (status) => {
    const mail = mailItem("r1", { from: "info@zz-test.example" });
    const fake = installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { pages: [[mail]], delta: "old" }, sentitems: { pages: [[]], delta: "s1" } }));
    await syncMailbox(ctx);
    expect(await rows()).toHaveLength(1);
    const fresh = deltaHandler({ inbox: { pages: [[mail, mailItem("r2", { from: "info@zz-test.example" })]], delta: "fresh" }, sentitems: { resume: { s1: [] } } });
    fake.on("GET", DELTA, (request) => (request.query.get("$deltatoken") === "old" ? graphErrorReply(status, "ErrorItemNotFound") : fresh(request)));
    const before = fake.calls("GET", DELTA).length;
    expect(await syncMailbox(ctx, new Date("2026-12-08T00:00:00Z"))).toMatchObject({ ok: true, linked: 1 });
    const second = fake.calls("GET", DELTA).slice(before);
    expect(second[0]?.query.get("$deltatoken")).toBe("old");
    expect(second[1]?.query.get("$filter")).toBe("receivedDateTime ge 2026-11-08T00:00:00.000Z");
    expect((await stateOf("inbox")).deltaLink).toContain("$deltatoken=fresh");
    expect(await rows()).toHaveLength(2);
  });

  it("does not repeat a fresh start that fails the same way", async () => {
    installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { pages: [[]], delta: "old" }, sentitems: { pages: [[]], delta: "s1" } }));
    await syncMailbox(ctx);
    const fake = installFakeGraph().on("GET", DELTA, (request) => (request.path.includes("/inbox/") ? graphErrorReply(404, "ErrorItemNotFound") : { json: { value: [], "@odata.deltaLink": "https://graph.microsoft.com/v1.0/x?$deltatoken=s1" } }));
    const result = await syncMailbox(ctx);
    expect(result).toMatchObject({ ok: false });
    expect(fake.calls("GET", DELTA).filter((r) => r.path.includes("/inbox/"))).toHaveLength(2);
  });
});
