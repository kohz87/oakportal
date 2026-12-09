import "./load-test-env";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { PermissionError } from "@/lib/errors";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { withAdvisoryLock } from "@/lib/jobs/with-advisory-lock";
import { logger } from "@/lib/log/logger";
import { loadAddressBook } from "@/server/mailbox-sync/load-address-book";
import { syncMailbox } from "@/server/mailbox-sync/sync-mailbox";
import { MAILBOX_SYSTEM_GRANTS } from "@/server/mailbox-sync/mailbox-sync-constants";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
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

// The mailbox sync against the fake Graph: first round, paging and resume, expired link, matching, dedupe, PDPA (nothing stored for
// unmatched mail, no body, no content in logs or the audit entry).
let wsId = "";
let ctx: Ctx;
let readerCtx: Ctx;
let a: { id: string };
let b: { id: string };
let holder: { id: string };
let connectorId = "";
const DELTA = "/users/:mb/mailFolders/:f/messages/delta";

beforeAll(async () => {
  const ws = await makeWorkspace("mailbox-sync");
  wsId = ws.id;
  const fixture = await makeMailboxFixture(wsId);
  a = fixture.a;
  b = fixture.b;
  holder = fixture.holder;
  connectorId = fixture.connector.id;
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(wsId, [["communication", "READ"], ["communication", "CREATE"]]);
  await makeMembership(user.id, wsId, role.id);
  ctx = personCtx(user.id, wsId, role.id);
  const reader = await makeUser({ name: "Wei Ting Ong" });
  const readerRole = await makeRole(wsId, [["communication", "READ"]]);
  await makeMembership(reader.id, wsId, readerRole.id);
  readerCtx = personCtx(reader.id, wsId, readerRole.id);
});

beforeEach(async () => {
  clearTokenCache();
  await db.mailboxMessageLink.deleteMany({ where: { workspaceId: wsId } });
  await db.communication.deleteMany({ where: { workspaceId: wsId } });
  await db.mailboxSyncState.deleteMany({ where: { workspaceId: wsId } });
  await db.auditLog.deleteMany({ where: { workspaceId: wsId } });
});
afterEach(() => {
  vi.restoreAllMocks();
  expectAllScripted();
});
afterAll(async () => {
  await deleteTestWorkspace(db, wsId);
  await db.$disconnect();
});

const rows = () => db.communication.findMany({ where: { workspaceId: wsId }, orderBy: { createdAt: "asc" } });
const stateOf = (folder: string) => db.mailboxSyncState.findFirstOrThrow({ where: { workspaceId: wsId, folder } });

describe("first round and matching", () => {
  it("reads both folders with only the kept fields over the look-back, and stores matched mail only", async () => {
    const fake = installFakeGraph().on("GET", DELTA, deltaHandler({
      inbox: {
        pages: [[
          mailItem("in-company", { from: "STRANGER@elsewhere.example", to: [MAILBOX, "info@zz-test.example"] }),
          mailItem("in-contact-two", { from: "Alice@Client.example", to: [MAILBOX], cc: ["x@elsewhere.example"] }),
          mailItem("in-unmatched", { from: "stranger@elsewhere.example", to: [MAILBOX] }),
          mailItem("in-deleted-contact", { from: "gone@client.example", to: [MAILBOX] }),
        ]],
      },
      sentitems: { pages: [[mailItem("out-1", { from: MAILBOX, to: ["alice@client.example"] }), mailItem("out-none", { from: "OFFICE@firm.example", to: ["nobody@elsewhere.example"] })]] },
    }));
    const now = new Date("2026-12-08T00:00:00Z");
    const result = await syncMailbox(ctx, now);
    expect(result).toMatchObject({ status: "done", ok: true, linked: 5 });
    const first = fake.calls("GET", DELTA)[0];
    expect(first?.query.get("$select")).toBe("internetMessageId,subject,from,toRecipients,ccRecipients,receivedDateTime,sentDateTime,webLink,conversationId");
    expect(first?.query.get("$filter")).toBe("receivedDateTime ge 2026-11-08T00:00:00.000Z");
    expect(first?.headers.prefer).toBe("odata.maxpagesize=50");
    expect(fake.calls("GET", DELTA).map((r) => r.path.split("/")[4])).toEqual(["inbox", "sentitems"]);

    const all = await rows();
    // company address (case-insensitive) -> A; contact linked to A and B -> two rows for the contact mails; deleted contact -> nothing.
    expect(all.filter((r) => r.externalMessageId === "<in-company@mail.example>").map((r) => r.companyId)).toEqual([a.id]);
    expect(all.filter((r) => r.externalMessageId === "<in-contact-two@mail.example>").map((r) => r.companyId).sort()).toEqual([a.id, b.id].sort());
    expect(all.filter((r) => r.externalMessageId === "<out-1@mail.example>")).toHaveLength(2);
    expect(all.some((r) => /in-unmatched|in-deleted-contact|out-none/.test(r.externalMessageId ?? ""))).toBe(false);
    expect(all).toHaveLength(5);
    const inbound = all.find((r) => r.externalMessageId === "<in-company@mail.example>");
    expect(inbound).toMatchObject({
      channel: "EMAIL_CHANNEL", direction: "INBOUND", body: "", fromEmail: "stranger@elsewhere.example", toEmails: [MAILBOX, "info@zz-test.example"],
      threadId: "conv-in-company", webUrl: "https://outlook.office.com/mail/item/in-company", subject: "Subject in-company",
    });
    expect(all.find((r) => r.externalMessageId === "<out-1@mail.example>")?.direction).toBe("OUTBOUND");
    expect(await db.mailboxMessageLink.count({ where: { workspaceId: wsId } })).toBe(5);
    expect(fake.requests.some((r) => /body|attachments/i.test(r.url))).toBe(false);
  });

  it("stores nothing for mail between the shared mailbox and unknown people", async () => {
    installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { pages: [[mailItem("m1", { from: "x@elsewhere.example", to: [MAILBOX] })]] }, sentitems: { pages: [[]] } }));
    expect(await syncMailbox(ctx)).toMatchObject({ status: "done", seen: 1, linked: 0 });
    expect(await rows()).toHaveLength(0);
    expect(await db.mailboxMessageLink.count({ where: { workspaceId: wsId } })).toBe(0);
  });

  it("matches a mail sent to the mailbox itself only through the other addresses", async () => {
    installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { pages: [[mailItem("self", { from: MAILBOX.toUpperCase(), to: [MAILBOX] })]] }, sentitems: { pages: [[]] } }));
    expect(await syncMailbox(ctx)).toMatchObject({ linked: 0 });
  });
});

describe("the mailbox's own address", () => {
  it("never matches, even when a company has it on file in mixed case", async () => {
    expect((await loadAddressBook(ctx, MAILBOX)).has(MAILBOX)).toBe(false);
    installFakeGraph().on("GET", DELTA, deltaHandler({
      inbox: { pages: [[mailItem("self-1", { from: "stranger@elsewhere.example", to: [MAILBOX] })]] },
      sentitems: { pages: [[mailItem("self-2", { from: MAILBOX, to: [MAILBOX.toUpperCase(), "info@zz-test.example"] })]] },
    }));
    expect(await syncMailbox(ctx)).toMatchObject({ ok: true, seen: 2, linked: 1 });
    // The stranger's mail stores nothing; the other mail links the client's company only, not the one holding the mailbox address.
    expect((await rows()).map((r) => r.companyId)).toEqual([a.id]);
    expect((await rows()).some((r) => r.companyId === holder.id)).toBe(false);
  });
});

describe("odd messages", () => {
  it("stores a mail whose subject holds a NUL character, without it", async () => {
    installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { pages: [[mailItem("nul", { from: "info@zz-test.example", subject: "Invoice\u0000" })]] }, sentitems: { pages: [[]] } }));
    expect(await syncMailbox(ctx)).toMatchObject({ ok: true, linked: 1 });
    expect((await rows())[0]?.subject).toBe("Invoice");
  });

  it("matches a client beyond the 100th recipient, and stores only the first 100 addresses", async () => {
    const fillers = Array.from({ length: 119 }, (_, i) => "person" + i + "@elsewhere.example");
    installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { pages: [[mailItem("many", { from: MAILBOX, to: [...fillers, "info@zz-test.example"], cc: ["x@elsewhere.example"] })]] }, sentitems: { pages: [[]] } }));
    expect(await syncMailbox(ctx)).toMatchObject({ ok: true, linked: 1 });
    const [row] = await rows();
    expect(row?.companyId).toBe(a.id);
    expect(row?.toEmails).toHaveLength(100);
  });
});

describe("saved place", () => {
  it("starts again from the look-back window when a saved nextLink has expired, without doubling rows", async () => {
    const mails = [mailItem("n0", { from: "alice@client.example" }), mailItem("n1", { from: "info@zz-test.example" })];
    const fake = installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { pages: [[mails[0]], [mails[1]]], failAtPage: 1 }, sentitems: { pages: [[]] } }));
    expect(await syncMailbox(ctx)).toMatchObject({ ok: false });
    expect((await stateOf("inbox")).deltaLink).toContain("$skiptoken=1");
    expect(await rows()).toHaveLength(2);
    fake.on("GET", DELTA, deltaHandler({ inbox: { pages: [mails], goneSkip: [1], delta: "d2" }, sentitems: { pages: [[]] } }));
    const before = fake.calls("GET", DELTA).length;
    expect(await syncMailbox(ctx, new Date("2026-12-08T00:00:00Z"))).toMatchObject({ ok: true, linked: 1 });
    const second = fake.calls("GET", DELTA).slice(before);
    expect(second[0]?.query.get("$skiptoken")).toBe("1");
    expect(second[1]?.query.get("$filter")).toBe("receivedDateTime ge 2026-11-08T00:00:00.000Z");
    expect((await stateOf("inbox")).deltaLink).toContain("$deltatoken=d2");
    expect(await rows()).toHaveLength(3);
  });

  it("saves the place after each page and resumes from it after a failure", async () => {
    const pages = [[mailItem("p0", { from: "alice@client.example" })], [mailItem("p1", { from: "info@zz-test.example" })]];
    const fake = installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { pages, failAtPage: 1, delta: "d1" }, sentitems: { pages: [[]] } }));
    const failed = await syncMailbox(ctx);
    expect(failed).toMatchObject({ status: "done", ok: false, linked: 2 });
    const mid = await stateOf("inbox");
    expect(mid.deltaLink).toContain("$skiptoken=1");
    expect(mid).toMatchObject({ lastStatus: "failed", messagesLinked: 2 });
    expect(mid.lastError).not.toMatch(/boom/);

    // The second page works now; the run starts at the saved nextLink, not from the look-back.
    fake.on("GET", DELTA, deltaHandler({ inbox: { pages, delta: "d1" }, sentitems: { pages: [[]] } }));
    const before = fake.calls("GET", DELTA).length;
    expect(await syncMailbox(ctx)).toMatchObject({ ok: true, linked: 1 });
    const resumed = fake.calls("GET", DELTA).slice(before);
    expect(resumed[0]?.query.get("$skiptoken")).toBe("1");
    expect(resumed[0]?.query.get("$filter")).toBeNull();
    expect((await stateOf("inbox")).deltaLink).toContain("$deltatoken=d1");
    expect(await rows()).toHaveLength(3);
  });

  it("resumes from the deltaLink, adds new mail only, and ignores removed items and re-delivered mail", async () => {
    const fake = installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { pages: [[mailItem("r1", { from: "info@zz-test.example" })]], delta: "d1" }, sentitems: { pages: [[]], delta: "s1" } }));
    await syncMailbox(ctx);
    expect(await rows()).toHaveLength(1);
    fake.on("GET", DELTA, deltaHandler({
      inbox: { resume: { d1: [{ id: "graph-r1", "@removed": { reason: "deleted" } }, mailItem("r1", { from: "info@zz-test.example" }), mailItem("r2", { from: "info@zz-test.example" })] } },
      sentitems: { resume: { s1: [] } },
    }));
    const before = fake.calls("GET", DELTA).length;
    expect(await syncMailbox(ctx)).toMatchObject({ ok: true, seen: 2, linked: 1 });
    const second = fake.calls("GET", DELTA).slice(before);
    expect(second.map((r) => r.query.get("$deltatoken"))).toEqual(["d1", "s1"]);
    expect(second.every((r) => r.query.get("$filter") === null)).toBe(true);
    expect(await rows()).toHaveLength(2);
  });

  it("starts again from the look-back window when Graph says the link is gone, without doubling rows", async () => {
    const fake = installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { pages: [[mailItem("e1", { from: "info@zz-test.example" })]], delta: "old" }, sentitems: { pages: [[]], delta: "s1" } }));
    await syncMailbox(ctx);
    fake.on("GET", DELTA, deltaHandler({
      inbox: { gone: ["old"], pages: [[mailItem("e1", { from: "info@zz-test.example" }), mailItem("e2", { from: "info@zz-test.example" })]], delta: "fresh" },
      sentitems: { resume: { s1: [] } },
    }));
    const before = fake.calls("GET", DELTA).length;
    expect(await syncMailbox(ctx, new Date("2026-12-08T00:00:00Z"))).toMatchObject({ ok: true, linked: 1 });
    const second = fake.calls("GET", DELTA).slice(before);
    expect(second[0]?.query.get("$deltatoken")).toBe("old");
    expect(second[1]?.query.get("$filter")).toBe("receivedDateTime ge 2026-11-08T00:00:00.000Z");
    expect((await stateOf("inbox")).deltaLink).toContain("$deltatoken=fresh");
    expect(await rows()).toHaveLength(2);
  });

  it("keeps one row per company when the same mail is in Inbox and Sent Items, and on every re-run", async () => {
    const same = mailItem("both", { from: MAILBOX, to: ["alice@client.example"] });
    installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { pages: [[same]] }, sentitems: { pages: [[same]] } }));
    await syncMailbox(ctx);
    expect(await rows()).toHaveLength(2);
    await db.mailboxSyncState.updateMany({ where: { workspaceId: wsId }, data: { deltaLink: null } });
    await syncMailbox(ctx);
    expect(await rows()).toHaveLength(2);
    expect(await db.mailboxMessageLink.count({ where: { workspaceId: wsId } })).toBe(2);
  });
});

describe("failure, permission and privacy", () => {
  it("says the app may not read the mailbox on a 403, without logging mail details", async () => {
    installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { failWith: { status: 403, json: { error: { code: "ErrorAccessDenied", message: "no" } } } }, sentitems: { failWith: { status: 403, json: { error: { code: "ErrorAccessDenied", message: "no" } } } } }));
    const warn = vi.spyOn(logger, "warn");
    const result = await syncMailbox(ctx);
    expect(result).toMatchObject({ status: "done", ok: false, linked: 0 });
    const state = await stateOf("inbox");
    expect(state.lastStatus).toBe("failed");
    expect(state.lastError).toMatch(/may not read this mailbox/);
    expect(JSON.stringify(warn.mock.calls)).not.toContain(MAILBOX);
  });

  it("refuses a person who may not create communications, and calls nothing", async () => {
    const fake = installFakeGraph();
    await expect(syncMailbox(readerCtx)).rejects.toBeInstanceOf(PermissionError);
    expect(fake.requests).toHaveLength(0);
  });

  it("does nothing when Read email is off", async () => {
    const fake = installFakeGraph();
    const row = await db.connector.findUniqueOrThrow({ where: { id: connectorId } });
    const { encryptText } = await import("@/lib/crypto/encrypt-text");
    const { decryptText } = await import("@/lib/crypto/decrypt-text");
    const config = { ...JSON.parse(decryptText(row.configEncrypted)), syncMail: false };
    await db.connector.update({ where: { id: connectorId }, data: { configEncrypted: encryptText(JSON.stringify(config)) } });
    try {
      expect(await syncMailbox(ctx)).toEqual({ status: "not-configured" });
      expect(fake.requests).toHaveLength(0);
    } finally {
      await db.connector.update({ where: { id: connectorId }, data: { configEncrypted: row.configEncrypted } });
    }
  });

  it("does not start a second run in the same workspace", async () => {
    const fake = installFakeGraph();
    const held = await withAdvisoryLock("mailbox-sync:" + wsId, () => syncMailbox(ctx));
    expect(held).toEqual({ ran: true, value: { status: "already-running" } });
    expect(fake.requests).toHaveLength(0);
  });

  it("audits a run with counts only, for a person and for the background job's ctx", async () => {
    installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { pages: [[mailItem("au", { from: "info@zz-test.example", subject: "Secret subject ABC" })]], delta: "d1" }, sentitems: { pages: [[]], delta: "s1" } }));
    await syncMailbox(makeSystemCtx(wsId, "Mailbox sync", MAILBOX_SYSTEM_GRANTS));
    // A quiet run of the job writes no entry; a person's run always does.
    await syncMailbox(makeSystemCtx(wsId, "Mailbox sync", MAILBOX_SYSTEM_GRANTS));
    await syncMailbox(ctx);
    const audit = await db.auditLog.findMany({ where: { workspaceId: wsId, action: "MAILBOX_SYNCED" } });
    expect(audit).toHaveLength(2);
    expect(JSON.stringify(audit)).not.toMatch(/Secret subject|zz-test\.example|client\.example/);
    expect(audit.find((row) => row.actorType === "SYSTEM")?.after).toEqual({ seen: 1, linked: 1, ok: true });
  });
});
