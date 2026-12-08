import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { graphErrorReply } from "../helpers/fake-graph/graph-error-reply";
import { installFakeGraph } from "../helpers/fake-graph/install-fake-graph";
import { createTestWorkspace, type TestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";

const SECRET = "m365-secret-made-up-XYZ";
const PATH = "/users/:mailbox/sendMail";
const MSG = { to: ["alice@firm.example"], subject: "ZZ Test Pte. Ltd. reminder", text: "Hello Alice" };

let db: PrismaClient;
let storageDir: string;
const created: string[] = [];
let sendMail: typeof import("@/lib/mail/send-mail").sendMail;
let sendQueuedMail: typeof import("@/lib/mail/send-queued-mail").sendQueuedMail;
let recordOutbox: typeof import("@/lib/mail/record-outbox").recordOutbox;
let testConnector: typeof import("@/server/connectors/test-connector").testConnector;
const savedMode = process.env.MAIL_MODE;

async function addConnector(workspaceId: string, m365: Record<string, unknown>, isDefault = true, name = "Microsoft 365") {
  return db.connector.create({
    data: {
      workspaceId,
      type: "SHAREPOINT",
      name,
      provider: "microsoft-365",
      isDefault,
      configEncrypted: encryptText(JSON.stringify({ tenantId: "tenant-made-up", clientId: "client-made-up", clientSecret: SECRET, mailbox: "office@firm.example", ...m365 })),
    },
  });
}

async function workspace(label: string, m365: Record<string, unknown> | null): Promise<TestWorkspace> {
  const ws = await createTestWorkspace(db, label);
  created.push(ws.workspaceId);
  if (m365) await addConnector(ws.workspaceId, m365);
  return ws;
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-mail-graph-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
  ({ sendMail } = await import("@/lib/mail/send-mail"));
  ({ sendQueuedMail } = await import("@/lib/mail/send-queued-mail"));
  ({ recordOutbox } = await import("@/lib/mail/record-outbox"));
  ({ testConnector } = await import("@/server/connectors/test-connector"));
});

beforeEach(() => {
  clearTokenCache();
  delete process.env.MAIL_MODE;
});

afterEach(() => expectAllScripted());

afterAll(async () => {
  if (savedMode === undefined) delete process.env.MAIL_MODE;
  else process.env.MAIL_MODE = savedMode;
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
});

describe("mail through the Microsoft 365 connector", () => {
  it("sends through Graph when MAIL_MODE is unset and Send email is on; the row is SENT with transport graph and its id is in the header", async () => {
    const ws = await workspace("graph-ok", { sendMail: true });
    const fake = installFakeGraph().on("POST", PATH, { status: 202 });
    const result = await sendMail(ws.ctx, MSG);
    expect(result.mode).toBe("graph");
    const row = await db.outboxEmail.findUniqueOrThrow({ where: { id: result.id } });
    expect(row).toMatchObject({ status: "SENT", transport: "graph", error: null });
    expect(row.sentAt).not.toBeNull();
    const posts = fake.calls("POST", PATH);
    expect(posts).toHaveLength(1);
    expect(posts[0]?.path).toBe("/users/office@firm.example/sendMail");
    expect((posts[0]?.body as { message: { internetMessageHeaders: unknown } }).message.internetMessageHeaders).toEqual([{ name: "X-Oakportal-Outbox-Id", value: result.id }]);
  });

  it("MAIL_MODE=smtp does not stop Graph when Send email is on", async () => {
    process.env.MAIL_MODE = "smtp";
    const ws = await workspace("graph-over-smtp", { sendMail: true });
    installFakeGraph().on("POST", PATH, { status: 202 });
    expect((await sendMail(ws.ctx, MSG)).mode).toBe("graph");
  });

  it("MAIL_MODE=outbox set explicitly keeps the local outbox and never calls Graph", async () => {
    process.env.MAIL_MODE = "outbox";
    const ws = await workspace("graph-forced-outbox", { sendMail: true });
    const fake = installFakeGraph();
    const result = await sendMail(ws.ctx, MSG);
    expect(result.mode).toBe("outbox");
    expect(fake.requests).toHaveLength(0);
    expect(await readFile(join(storageDir, "outbox", result.id + ".txt"), "utf8")).toContain("Subject: ZZ Test Pte. Ltd. reminder");
    expect((await db.outboxEmail.findUniqueOrThrow({ where: { id: result.id } })).transport).toBe("outbox");
  });

  it.each([["Send email is off"], ["the connector is disabled"], ["there is no connector"]])("behaves as before when %s", async (label) => {
    const ws = await workspace("graph-off", label === "there is no connector" ? null : { sendMail: label !== "Send email is off" });
    if (label === "the connector is disabled") await db.connector.updateMany({ where: { workspaceId: ws.workspaceId }, data: { status: "DISABLED" } });
    const fake = installFakeGraph();
    expect((await sendMail(ws.ctx, MSG)).mode).toBe("outbox");
    expect(fake.requests).toHaveLength(0);
  });

  it("a refused send (403) marks the row FAILED with a plain note and no secret, and throws", async () => {
    const ws = await workspace("graph-403", { sendMail: true });
    const fake = installFakeGraph().on("POST", PATH, graphErrorReply(403, "ErrorAccessDenied"));
    await expect(sendMail(ws.ctx, MSG)).rejects.toMatchObject({ code: "MAIL_GRAPH_FAILED" });
    const row = await db.outboxEmail.findFirstOrThrow({ where: { workspaceId: ws.workspaceId } });
    expect(row).toMatchObject({ status: "FAILED", transport: "graph", sentAt: null });
    expect(row.error).toContain("refused the email (403)");
    expect(row.error).not.toContain("ErrorAccessDenied");
    expect(row.error).not.toContain(SECRET);
    expect(fake.calls("POST", PATH)).toHaveLength(1);
  });

  it("a connector that is not marked default is used when it is the only enabled one", async () => {
    const ws = await workspace("graph-not-default", null);
    await addConnector(ws.workspaceId, { sendMail: true }, false);
    installFakeGraph().on("POST", PATH, { status: 202 });
    expect((await sendMail(ws.ctx, MSG)).mode).toBe("graph");
  });

  it("with two enabled connectors the default one is used, and with none default no Graph mail is sent", async () => {
    const ws = await workspace("graph-two", null);
    await addConnector(ws.workspaceId, { sendMail: false }, true, "Microsoft 365 A");
    await addConnector(ws.workspaceId, { sendMail: true, mailbox: "other@firm.example" }, false, "Microsoft 365 B");
    expect((await sendMail(ws.ctx, MSG)).mode).toBe("outbox");
    await db.connector.updateMany({ where: { workspaceId: ws.workspaceId, name: "Microsoft 365 A" }, data: { isDefault: false } });
    await db.connector.updateMany({ where: { workspaceId: ws.workspaceId, name: "Microsoft 365 B" }, data: { isDefault: true } });
    const fake = installFakeGraph().on("POST", PATH, { status: 202 });
    expect((await sendMail(ws.ctx, MSG)).mode).toBe("graph");
    expect(fake.calls("POST", PATH)[0]?.path).toBe("/users/other@firm.example/sendMail");
    await db.connector.updateMany({ where: { workspaceId: ws.workspaceId }, data: { isDefault: false } });
    const quiet = installFakeGraph();
    expect((await sendMail(ws.ctx, MSG)).mode).toBe("outbox");
    expect(quiet.requests).toHaveLength(0);
  });

  it("the test email is not sent when real mail would not use that connector", async () => {
    const ws = await workspace("graph-test-unused", null);
    await addConnector(ws.workspaceId, { sendMail: true }, false, "Microsoft 365 A");
    const second = await addConnector(ws.workspaceId, { sendMail: true }, false, "Microsoft 365 B");
    const personCtx = makeSystemCtx(ws.workspaceId, "Setup person", ["connectors:read", "connectors:update"]);
    const fake = installFakeGraph();
    const result = await testConnector(personCtx, { connectorId: second.id, testRecipient: "alice@firm.example" });
    expect(result.ok).toBe(false);
    expect(result.message).toContain("no test email was sent");
    expect(result.message).not.toMatch(/MAIL_MODE/);
    expect(fake.calls("POST", PATH)).toHaveLength(0);
  });

  it("the sign-in pages count email as on for MAIL_MODE=smtp, or unset with Graph sending set up, and off for outbox", async () => {
    const { readSignInMailOn } = await import("@/lib/mail/read-sign-in-mail-on");
    const { clearSignInMailCache } = await import("@/lib/mail/clear-sign-in-mail-cache");
    clearSignInMailCache();
    process.env.MAIL_MODE = "smtp";
    expect(await readSignInMailOn()).toBe(true);
    process.env.MAIL_MODE = "outbox";
    const ws = await workspace("graph-sign-in", { sendMail: true });
    expect(await readSignInMailOn()).toBe(false);
    process.env.MAIL_MODE = "wrong";
    expect(await readSignInMailOn()).toBe(false);
    delete process.env.MAIL_MODE;
    // Unset: on when every active workspace sends through Graph. The shared test database holds other workspaces, so only this one is listed.
    const { db: appDb } = await import("@/lib/db/client");
    const spy = vi.spyOn(appDb.workspace, "findMany").mockResolvedValue([{ id: ws.workspaceId }] as never);
    try {
      expect(await readSignInMailOn()).toBe(true);
    } finally {
      spy.mockRestore();
    }
  });

  const noRowTransport = {
    kind: "graph" as const,
    setup: { connectorId: "c", credentials: { tenantId: "tenant-made-up", clientId: "client-made-up", clientSecret: SECRET }, mailbox: "office@firm.example" },
  };

  it("a database error after the 202 does not turn the sent mail into a failure", async () => {
    const ws = await workspace("graph-db-after-202", null);
    const fake = installFakeGraph().on("POST", PATH, { status: 202 });
    // No outbox row has this id, so the SENT update fails with a database error.
    await expect(sendQueuedMail(ws.ctx, "no-such-outbox-row", MSG, noRowTransport)).resolves.toBeUndefined();
    expect(fake.calls("POST", PATH)).toHaveLength(1);
  });

  it("a failing FAILED update does not replace the original error", async () => {
    const ws = await workspace("graph-db-in-catch", null);
    installFakeGraph().on("POST", PATH, () => {
      throw new DOMException("The operation timed out.", "TimeoutError");
    });
    await expect(sendQueuedMail(ws.ctx, "no-such-outbox-row", MSG, noRowTransport)).rejects.toMatchObject({ code: "MAIL_GRAPH_MAYBE_SENT" });
  });

  it("the sign-in answer is kept for 60 seconds and forgotten when asked", async () => {
    const { readSignInMailOn } = await import("@/lib/mail/read-sign-in-mail-on");
    const { clearSignInMailCache } = await import("@/lib/mail/clear-sign-in-mail-cache");
    delete process.env.MAIL_MODE;
    clearSignInMailCache();
    const t0 = Date.now();
    const first = await readSignInMailOn(t0);
    const { db: appDb } = await import("@/lib/db/client");
    const spy = vi.spyOn(appDb.workspace, "findMany");
    expect(await readSignInMailOn(t0 + 59_000)).toBe(first);
    expect(spy).not.toHaveBeenCalled();
    await readSignInMailOn(t0 + 61_000);
    expect(spy).toHaveBeenCalled();
    spy.mockClear();
    clearSignInMailCache();
    await readSignInMailOn(t0 + 62_000);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  }, 30_000);

  it("a timeout marks the row FAILED with 'may have been sent' and sends nothing a second time", async () => {
    const ws = await workspace("graph-timeout", { sendMail: true });
    const fake = installFakeGraph().on("POST", PATH, () => {
      throw new DOMException("The operation timed out.", "TimeoutError");
    });
    await expect(sendMail(ws.ctx, MSG)).rejects.toMatchObject({ code: "MAIL_GRAPH_MAYBE_SENT" });
    const row = await db.outboxEmail.findFirstOrThrow({ where: { workspaceId: ws.workspaceId } });
    expect(row.status).toBe("FAILED");
    expect(row.error).toContain("may have been sent");
    expect(fake.calls("POST", PATH)).toHaveLength(1);
  });

  it("the invitation mail helper tells a send that may have gone out from one that failed", async () => {
    const { deliverMail } = await import("@/server/admin-identity/deliver-mail");
    const ws = await workspace("graph-deliver", { sendMail: true });
    installFakeGraph().on("POST", PATH, () => {
      throw new DOMException("The operation timed out.", "TimeoutError");
    });
    expect(await deliverMail(ws.ctx, MSG)).toBe("maybe_sent");
    clearTokenCache();
    installFakeGraph().on("POST", PATH, graphErrorReply(403, "ErrorAccessDenied"));
    expect(await deliverMail(ws.ctx, MSG)).toBe("failed");
  });

  it("sendQueuedMail makes the same choice for a mail queued inside a transaction", async () => {
    const ws = await workspace("graph-queued", { sendMail: true });
    const fake = installFakeGraph().on("POST", PATH, { status: 202 });
    const id = await recordOutbox(ws.ctx, MSG, "QUEUED");
    await sendQueuedMail(ws.ctx, id, MSG);
    expect(await db.outboxEmail.findUniqueOrThrow({ where: { id } })).toMatchObject({ status: "SENT", transport: "graph" });
    expect(fake.calls("POST", PATH)).toHaveLength(1);
  });

  it("sendQueuedMail marks FAILED on a 400 and rethrows", async () => {
    const ws = await workspace("graph-queued-400", { sendMail: true });
    installFakeGraph().on("POST", PATH, graphErrorReply(400, "ErrorInvalidRecipients"));
    const id = await recordOutbox(ws.ctx, MSG, "QUEUED");
    await expect(sendQueuedMail(ws.ctx, id, MSG)).rejects.toMatchObject({ code: "MAIL_GRAPH_FAILED" });
    expect(await db.outboxEmail.findUniqueOrThrow({ where: { id } })).toMatchObject({ status: "FAILED", transport: "graph" });
  });

  it("the connector's Send a test email goes to the person, is audited, and shows no secret", async () => {
    const ws = await workspace("graph-test-mail", { sendMail: true });
    const connector = await db.connector.findFirstOrThrow({ where: { workspaceId: ws.workspaceId } });
    const personCtx = makeSystemCtx(ws.workspaceId, "Setup person", ["connectors:read", "connectors:update"]);
    const fake = installFakeGraph().on("POST", PATH, { status: 202 });
    const result = await testConnector(personCtx, { connectorId: connector.id, testRecipient: "alice@firm.example" });
    expect(result).toMatchObject({ ok: true, status: "PASSED" });
    expect(result.message).toContain("Send email: ok, a test message was sent to alice@firm.example");
    const post = fake.calls("POST", PATH)[0];
    expect((post?.body as { message: { toRecipients: unknown } }).message.toRecipients).toEqual([{ emailAddress: { address: "alice@firm.example" } }]);
    const audit = await db.auditLog.findMany({ where: { workspaceId: ws.workspaceId, action: "CONNECTOR_TESTED" } });
    expect(audit).toHaveLength(1);
    expect(JSON.stringify(audit) + result.message).not.toContain(SECRET);
  });

  it("a test email that Graph refuses fails the test with a plain message", async () => {
    const ws = await workspace("graph-test-mail-403", { sendMail: true });
    const connector = await db.connector.findFirstOrThrow({ where: { workspaceId: ws.workspaceId } });
    const personCtx = makeSystemCtx(ws.workspaceId, "Setup person", ["connectors:read", "connectors:update"]);
    installFakeGraph().on("POST", PATH, graphErrorReply(403, "ErrorAccessDenied"));
    const result = await testConnector(personCtx, { connectorId: connector.id, testRecipient: "alice@firm.example" });
    expect(result.ok).toBe(false);
    expect(result.message).toContain("Send email: Microsoft 365 refused the email (403)");
    expect(result.message).not.toContain("ErrorAccessDenied");
  });
});
