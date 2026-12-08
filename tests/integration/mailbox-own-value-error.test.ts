import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { isOwnValueError } from "@/server/mailbox-sync/is-own-value-error";
import type { MailMessage } from "@/server/mailbox-sync/mail-message";
import { storeMailMessage } from "@/server/mailbox-sync/store-mail-message";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { MAILBOX } from "./helpers/mailbox-address";
import { makeMailboxFixture } from "./helpers/make-mailbox-fixture";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// The sync cuts every value to its column, so a value the database refuses cannot normally reach the store. These tests hand the store such
// values directly, so the real database error (not a made-up one) is what isOwnValueError has to recognise.
let wsId = "";
let ctx: Ctx;
let connectorId = "";
let companyId = "";

beforeAll(async () => {
  const ws = await makeWorkspace("mailbox-own-value");
  wsId = ws.id;
  const fixture = await makeMailboxFixture(wsId);
  connectorId = fixture.connector.id;
  companyId = fixture.a.id;
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(wsId, [["communication", "READ"], ["communication", "CREATE"]]);
  await makeMembership(user.id, wsId, role.id);
  ctx = personCtx(user.id, wsId, role.id);
});
afterAll(async () => {
  await deleteTestWorkspace(db, wsId);
  await db.$disconnect();
});

const message = (over: Partial<MailMessage>): MailMessage => ({
  internetMessageId: "<own-value@mail.example>", subject: "Hello", from: "info@zz-test.example", recipients: ["alice@client.example"],
  sentAt: new Date("2026-12-05T01:00:00Z"), webLink: null, conversationId: null, ...over,
});
const target = () => ({ connectorId, mailbox: MAILBOX, lookbackDays: 30, credentials: { tenantId: "t", clientId: "c", clientSecret: "s" } });
const failure = async (over: Partial<MailMessage>) => {
  try {
    await storeMailMessage(ctx, target(), message(over), [companyId]);
  } catch (err) {
    return err;
  }
  throw new Error("The store did not fail.");
};

describe("isOwnValueError with the real database errors", () => {
  it("recognises a message id longer than its column", async () => {
    expect(isOwnValueError(await failure({ internetMessageId: "<" + "x".repeat(1000) + "@mail.example>" }))).toBe(true);
  });

  it("recognises a text the database refuses (a NUL character)", async () => {
    expect(isOwnValueError(await failure({ internetMessageId: "<nul@mail.example>", subject: "Hello\u0000there" }))).toBe(true);
  });

  it("stored nothing for either message", async () => {
    expect(await db.communication.count({ where: { workspaceId: wsId } })).toBe(0);
  });
});
