import "./load-test-env";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { upsertConnector } from "@/server/connectors/upsert-connector";
import { syncMailbox } from "@/server/mailbox-sync/sync-mailbox";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { installFakeGraph } from "../helpers/fake-graph/install-fake-graph";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { deltaHandler } from "./helpers/delta-handler";
import { MAILBOX } from "./helpers/mailbox-address";
import { makeMailboxFixture } from "./helpers/make-mailbox-fixture";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

// Saving the Microsoft 365 connector with another shared mailbox drops the saved places of the old one, so the new mailbox is read from the look-back window.
let wsId = "";
let ctx: Ctx;
let connectorId = "";
const DELTA = "/users/:mb/mailFolders/:f/messages/delta";
const values = (mailbox: string) => ({ tenantId: "tenant-made-up", clientId: "client-made-up", clientSecret: "", mailbox, syncMail: true, lookbackDays: 30 });

beforeAll(async () => {
  const ws = await makeWorkspace("mailbox-connector");
  wsId = ws.id;
  connectorId = (await makeMailboxFixture(wsId)).connector.id;
  const user = await makeUser({ name: "Arjun Nair" });
  const role = await makeRole(wsId, [["connectors", "READ"], ["connectors", "UPDATE"], ["communication", "READ"], ["communication", "CREATE"]]);
  await makeMembership(user.id, wsId, role.id);
  ctx = personCtx(user.id, wsId, role.id);
});
beforeEach(async () => {
  clearTokenCache();
  await upsertConnector(ctx, { id: connectorId, type: "SHAREPOINT", values: values(MAILBOX) });
  await db.mailboxSyncState.deleteMany({ where: { workspaceId: wsId } });
  installFakeGraph().on("GET", DELTA, deltaHandler({ inbox: { pages: [[]], delta: "d1" }, sentitems: { pages: [[]], delta: "s1" } }));
  await syncMailbox(ctx);
});
afterEach(() => expectAllScripted());
afterAll(async () => {
  await deleteTestWorkspace(db, wsId);
  await db.$disconnect();
});

const states = () => db.mailboxSyncState.findMany({ where: { connectorId } });

describe("saving the connector with another mailbox", () => {
  it("clears the saved places and counts of the old mailbox", async () => {
    expect((await states()).every((s) => s.deltaLink !== null)).toBe(true);
    await upsertConnector(ctx, { id: connectorId, type: "SHAREPOINT", values: values("clients@firm.example") });
    const after = await states();
    expect(after).toHaveLength(2);
    expect(after.every((s) => s.deltaLink === null && s.messagesSeen === 0 && s.messagesLinked === 0 && s.lastSyncedAt === null)).toBe(true);
  });

  it("keeps them when the mailbox is the same (only its letter case differs)", async () => {
    await upsertConnector(ctx, { id: connectorId, type: "SHAREPOINT", values: { ...values(MAILBOX.toUpperCase()), lookbackDays: 60 } });
    expect((await states()).every((s) => s.deltaLink !== null)).toBe(true);
  });
});
