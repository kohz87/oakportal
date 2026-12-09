import "./load-test-env";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { upsertConnector } from "@/server/connectors/upsert-connector";
import { syncMailbox } from "@/server/mailbox-sync/sync-mailbox";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { installFakeGraph } from "../helpers/fake-graph/install-fake-graph";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { deltaHandler } from "./helpers/delta-handler";
import { mailItem } from "./helpers/mail-item";
import { MAILBOX } from "./helpers/mailbox-address";
import { makeMailboxFixture } from "./helpers/make-mailbox-fixture";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// A sync that is running when an admin changes the mailbox, or switches Read email off, stops at the end of its page: it saves no place for
// the old mailbox, reads no further page and (for a changed mailbox) does not go on to the next folder. The change happens while the first
// message of page one is being stored (the hook below), which is when a long first sync would be running.
const mocks = vi.hoisted(() => ({ onFirstStore: null as null | (() => Promise<void>), beforeCheck: null as null | (() => Promise<void>) }));
// The settings check, with a hook that runs just before it (to change the settings at a chosen moment of the run).
vi.mock("@/server/mailbox-sync/is-target-unchanged", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/mailbox-sync/is-target-unchanged")>();
  return {
    isTargetUnchanged: async (...args: Parameters<typeof actual.isTargetUnchanged>) => {
      if (mocks.beforeCheck) await mocks.beforeCheck();
      return actual.isTargetUnchanged(...args);
    },
  };
});
vi.mock("@/server/mailbox-sync/store-mail-message", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/server/mailbox-sync/store-mail-message")>();
  return {
    storeMailMessage: async (...args: Parameters<typeof actual.storeMailMessage>) => {
      const hook = mocks.onFirstStore;
      mocks.onFirstStore = null;
      if (hook) await hook();
      return actual.storeMailMessage(...args);
    },
  };
});

let wsId = "";
let ctx: Ctx;
let connectorId = "";
const DELTA = "/users/:mb/mailFolders/:f/messages/delta";
const values = (mailbox: string, syncMail = true) => ({ tenantId: "tenant-made-up", clientId: "client-made-up", clientSecret: "", mailbox, syncMail, lookbackDays: 30 });
const save = (mailbox: string, syncMail = true) => upsertConnector(ctx, { id: connectorId, type: "SHAREPOINT", values: values(mailbox, syncMail) });
const twoPages = () => ({
  inbox: { pages: [[mailItem("s1", { from: "info@zz-test.example" })], [mailItem("s2", { from: "info@zz-test.example" })]], delta: "d1" },
  sentitems: { pages: [[]], delta: "s1" },
});

beforeAll(async () => {
  const ws = await makeWorkspace("mailbox-stop");
  wsId = ws.id;
  connectorId = (await makeMailboxFixture(wsId)).connector.id;
  const user = await makeUser({ name: "Arjun Nair" });
  const role = await makeRole(wsId, [["connectors", "READ"], ["connectors", "UPDATE"], ["communication", "READ"], ["communication", "CREATE"]]);
  await makeMembership(user.id, wsId, role.id);
  ctx = personCtx(user.id, wsId, role.id);
});
beforeEach(async () => {
  clearTokenCache();
  mocks.onFirstStore = null;
  mocks.beforeCheck = null;
  await save(MAILBOX);
  await db.mailboxMessageLink.deleteMany({ where: { workspaceId: wsId } });
  await db.communication.deleteMany({ where: { workspaceId: wsId } });
  await db.mailboxSyncState.deleteMany({ where: { workspaceId: wsId } });
});
afterEach(() => expectAllScripted());
afterAll(async () => {
  await deleteTestWorkspace(db, wsId);
  await db.$disconnect();
});

const states = () => db.mailboxSyncState.findMany({ where: { connectorId } });

describe("the mailbox is changed while a sync runs", () => {
  it("keeps no link of the old mailbox, reads no more of it, and the next run reads the new mailbox from the look-back window", async () => {
    const fake = installFakeGraph().on("GET", DELTA, deltaHandler(twoPages()));
    mocks.onFirstStore = async () => void (await save("clients@firm.example"));
    const result = await syncMailbox(ctx, new Date("2026-12-08T00:00:00Z"));
    expect(result).toMatchObject({ status: "done", ok: false });
    // Only the first page of the old mailbox's inbox was asked for: no second page, and no Sent Items.
    expect(fake.calls("GET", DELTA).map((r) => r.path.split("/")[2] + " " + r.path.split("/")[4])).toEqual([MAILBOX + " inbox"]);
    expect((await states()).filter((s) => s.deltaLink !== null)).toEqual([]);

    const next = installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { pages: [[]], delta: "n1" }, sentitems: { pages: [[]], delta: "n2" } }));
    expect(await syncMailbox(ctx, new Date("2026-12-08T00:00:00Z"))).toMatchObject({ ok: true });
    const calls = next.calls("GET", DELTA);
    expect(calls.map((r) => r.path.split("/")[2])).toEqual(["clients@firm.example", "clients@firm.example"]);
    expect(calls[0]?.query.get("$filter")).toBe("receivedDateTime ge 2026-11-08T00:00:00.000Z");
    expect(calls[0]?.query.get("$skiptoken")).toBeNull();
  });
});

describe("Read email is switched off while a sync runs", () => {
  it("asks for no later page and saves no place", async () => {
    const fake = installFakeGraph().on("GET", DELTA, deltaHandler(twoPages()));
    mocks.onFirstStore = async () => void (await save(MAILBOX, false));
    const result = await syncMailbox(ctx);
    expect(result).toMatchObject({ status: "done", ok: false });
    expect(fake.calls("GET", DELTA)).toHaveLength(1);
    expect((await states()).filter((s) => s.deltaLink !== null)).toEqual([]);
    // The second page's mail was never read.
    expect((await db.communication.findMany({ where: { workspaceId: wsId } })).map((r) => r.externalMessageId)).not.toContain("<s2@mail.example>");
    expect(await syncMailbox(ctx)).toEqual({ status: "not-configured" });
  });
});

describe("Read email is switched off while a page is being fetched", () => {
  it("stores nothing of that page, keeps the place at it and asks for no further page", async () => {
    const fake = installFakeGraph().on("GET", DELTA, deltaHandler(twoPages()));
    let done = false;
    // The check that runs once page two has arrived (two delta requests made) finds the switch already off.
    mocks.beforeCheck = async () => {
      if (done || fake.calls("GET", DELTA).length < 2) return;
      done = true;
      await save(MAILBOX, false);
    };
    const result = await syncMailbox(ctx);
    expect(result).toMatchObject({ status: "done", ok: false });
    expect(done).toBe(true);
    expect(fake.calls("GET", DELTA)).toHaveLength(2);
    expect((await db.communication.findMany({ where: { workspaceId: wsId } })).map((r) => r.externalMessageId)).toEqual(["<s1@mail.example>"]);
    expect((await states()).find((s) => s.folder === "inbox")?.deltaLink).toContain("$skiptoken=1");
  });
});

describe("the saved places are reset while a sync runs", () => {
  it("stops at once when its own row is gone, even with the same mailbox", async () => {
    const fake = installFakeGraph().on("GET", DELTA, deltaHandler(twoPages()));
    mocks.onFirstStore = async () => void (await db.mailboxSyncState.deleteMany({ where: { connectorId } }));
    expect(await syncMailbox(ctx)).toMatchObject({ status: "done", ok: false });
    expect(fake.calls("GET", DELTA)).toHaveLength(1);
    expect(await states()).toHaveLength(0);
  });
});
