import "./load-test-env";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { decryptText } from "@/lib/crypto/decrypt-text";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { sendClientEmail } from "@/server/communication/send-client-email";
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

// With "Send email" and "Read the mailbox" both on, a client email sent from the app shows once in Communication: the Sent Items copy the
// sync reads is linked to the row the send wrote, not added again.
const SEND = "/users/:mb/sendMail";
const DELTA = "/users/:mb/mailFolders/:f/messages/delta";
const savedMode = process.env.MAIL_MODE;
let wsId = "";
let ctx: Ctx;
let a: { id: string };
let contactId = "";

beforeAll(async () => {
  const ws = await makeWorkspace("mailbox-sent-copy");
  wsId = ws.id;
  const fixture = await makeMailboxFixture(wsId);
  a = fixture.a;
  const config = JSON.parse(decryptText(fixture.connector.configEncrypted));
  await db.connector.update({ where: { id: fixture.connector.id }, data: { configEncrypted: encryptText(JSON.stringify({ ...config, sendMail: true })) } });
  contactId = (await db.contactDetail.findFirstOrThrow({ where: { workspaceId: wsId, value: "alice@client.example" } })).contactId!;
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(wsId, [["communication", "READ"], ["communication", "CREATE"], ["contacts", "READ"]]);
  await makeMembership(user.id, wsId, role.id);
  ctx = personCtx(user.id, wsId, role.id);
  delete process.env.MAIL_MODE;
});
beforeEach(async () => {
  clearTokenCache();
  await db.mailboxMessageLink.deleteMany({ where: { workspaceId: wsId } });
  await db.communication.deleteMany({ where: { workspaceId: wsId } });
  await db.mailboxSyncState.deleteMany({ where: { workspaceId: wsId } });
});
afterEach(() => expectAllScripted());
afterAll(async () => {
  if (savedMode === undefined) delete process.env.MAIL_MODE;
  else process.env.MAIL_MODE = savedMode;
  await deleteTestWorkspace(db, wsId);
  await db.$disconnect();
});

const onA = () => db.communication.findMany({ where: { workspaceId: wsId, companyId: a.id }, orderBy: { createdAt: "asc" } });
const SUBJECT = "Your filing is due";

describe("the Sent Items copy of a client email sent from the app", () => {
  it("is linked to the row the send wrote: one Communication on the company, with the Outlook link", async () => {
    const fake = installFakeGraph().on("POST", SEND, { status: 202 });
    const sent = await sendClientEmail(ctx, { companyId: a.id, contactIds: [contactId], subject: SUBJECT, body: "Hello Alice, please send the documents." });
    expect(sent).toMatchObject({ sentTo: 1 });
    expect(fake.calls("POST", SEND)).toHaveLength(1);
    fake.on("GET", DELTA, deltaHandler({
      inbox: { pages: [[]], delta: "d1" },
      sentitems: { pages: [[mailItem("copy-1", { from: MAILBOX, to: ["Alice@Client.example"], subject: SUBJECT, sentAt: new Date().toISOString() })]], delta: "s1" },
    }));
    expect(await syncMailbox(ctx)).toMatchObject({ status: "done", ok: true });
    const rows = await onA();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      id: sent.communicationId, body: "Hello Alice, please send the documents.", externalMessageId: "<copy-1@mail.example>", webUrl: "https://outlook.office.com/mail/item/copy-1",
    });
    expect(rows[0]?.fromUserId).not.toBeNull();
    expect(await db.mailboxMessageLink.count({ where: { workspaceId: wsId, companyId: a.id, communicationId: sent.communicationId } })).toBe(1);
    // A second read of the same copy changes nothing.
    await db.mailboxSyncState.updateMany({ where: { workspaceId: wsId }, data: { deltaLink: null } });
    await syncMailbox(ctx);
    expect(await onA()).toHaveLength(1);
  });

  it("still gets its own row when no send of the app matches it (another subject, or a send long before)", async () => {
    installFakeGraph().on("POST", SEND, { status: 202 });
    const sent = await sendClientEmail(ctx, { companyId: a.id, contactIds: [contactId], subject: SUBJECT, body: "Hello Alice." });
    installFakeGraph().on("GET", DELTA, deltaHandler({
      inbox: { pages: [[]], delta: "d1" },
      sentitems: {
        pages: [[
          mailItem("other-subject", { from: MAILBOX, to: ["alice@client.example"], subject: "A different subject", sentAt: new Date().toISOString() }),
          mailItem("long-before", { from: MAILBOX, to: ["alice@client.example"], subject: SUBJECT, sentAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString() }),
        ]],
        delta: "s1",
      },
    }));
    await syncMailbox(ctx);
    const rows = await onA();
    expect(rows).toHaveLength(3);
    expect(rows.find((r) => r.id === sent.communicationId)?.externalMessageId).toBeNull();
  });

  it("links the copy of each recipient of one send to the same row (one row, two links)", async () => {
    const bo = await db.contact.create({ data: { workspaceId: wsId, fullName: "Bo Lim" } });
    await db.contactDetail.create({ data: { workspaceId: wsId, contactId: bo.id, detailType: "EMAIL", value: "bo@client.example" } });
    await db.companyContact.create({ data: { workspaceId: wsId, companyId: a.id, contactId: bo.id, relationship: "Director" } });
    const fake = installFakeGraph().on("POST", SEND, [{ status: 202 }, { status: 202 }]);
    const sent = await sendClientEmail(ctx, { companyId: a.id, contactIds: [contactId, bo.id], subject: SUBJECT, body: "Hello both." });
    expect(sent).toMatchObject({ sentTo: 2 });
    expect(fake.calls("POST", SEND)).toHaveLength(2);
    const now = new Date().toISOString();
    fake.on("GET", DELTA, deltaHandler({
      inbox: { pages: [[]], delta: "d1" },
      sentitems: {
        pages: [[
          mailItem("two-a", { from: MAILBOX, to: ["alice@client.example"], subject: SUBJECT, sentAt: now }),
          mailItem("two-b", { from: MAILBOX, to: ["bo@client.example"], subject: SUBJECT, sentAt: now }),
        ]],
        delta: "s1",
      },
    }));
    await syncMailbox(ctx);
    const rows = await onA();
    expect(rows).toHaveLength(1);
    expect(rows[0]?.id).toBe(sent.communicationId);
    expect(await db.mailboxMessageLink.count({ where: { workspaceId: wsId, communicationId: sent.communicationId } })).toBe(2);
  });

  it("gives a separate Outlook mail with the same subject its own row once the send's copies are all linked", async () => {
    const fake = installFakeGraph().on("POST", SEND, { status: 202 });
    const sent = await sendClientEmail(ctx, { companyId: a.id, contactIds: [contactId], subject: SUBJECT, body: "Hello Alice." });
    fake.on("GET", DELTA, deltaHandler({
      inbox: { pages: [[]], delta: "d1" },
      sentitems: {
        pages: [[
          mailItem("app-copy", { from: MAILBOX, to: ["alice@client.example"], subject: SUBJECT, sentAt: new Date().toISOString() }),
          mailItem("by-hand", { from: MAILBOX, to: ["alice@client.example"], subject: SUBJECT, sentAt: new Date(Date.now() + 5 * 60 * 1000).toISOString() }),
        ]],
        delta: "s1",
      },
    }));
    await syncMailbox(ctx);
    const rows = await onA();
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.id === sent.communicationId)?.externalMessageId).toBe("<app-copy@mail.example>");
    expect(rows.find((r) => r.id !== sent.communicationId)?.externalMessageId).toBe("<by-hand@mail.example>");
  });
});
