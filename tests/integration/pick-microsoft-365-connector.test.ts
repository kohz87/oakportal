import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { db } from "@/lib/db/client";
import { loadGraphMailSetup } from "@/lib/mail/load-graph-mail-setup";
import { pickMicrosoft365Connector } from "@/server/connectors/pick-microsoft-365-connector";
import { firmCalendarSettings } from "@/server/firm-calendar/firm-calendar-settings";
import { loadMailboxTarget } from "@/server/mailbox-sync/load-mailbox-target";
import { loadSharePointConnector } from "@/server/sharepoint/load-sharepoint-connector";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { SHAREPOINT_VALUES } from "./helpers/make-sharepoint-connector";
import { makeWorkspace } from "./helpers/make-workspace";

// Every Microsoft 365 feature (mail, mailbox, SharePoint, calendar) uses the same connector: the enabled default one, else the only enabled one.
const ALL_ON = { ...SHAREPOINT_VALUES, mailbox: "shared@firm.example", sendMail: true, syncMail: true, calendarEnabled: true };
const workspaces: string[] = [];

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function workspaceWith(label: string, connectors: { name: string; isDefault: boolean; status?: "ENABLED" | "DISABLED" }[]) {
  const workspace = await makeWorkspace(label);
  workspaces.push(workspace.id);
  for (const connector of connectors) {
    await db.connector.create({
      data: {
        workspaceId: workspace.id,
        type: "SHAREPOINT",
        name: connector.name,
        provider: "microsoft-graph",
        isDefault: connector.isDefault,
        status: connector.status ?? "ENABLED",
        configEncrypted: encryptText(JSON.stringify(ALL_ON)),
      },
    });
  }
  return makeSystemCtx(workspace.id, "Connector pick test", []);
}

async function everyFeatureUses(ctx: Awaited<ReturnType<typeof workspaceWith>>) {
  return [
    (await pickMicrosoft365Connector(ctx))?.name ?? null,
    (await loadSharePointConnector(ctx)) ? "yes" : null,
    (await loadGraphMailSetup(ctx)) ? "yes" : null,
    (await loadMailboxTarget(ctx)) ? "yes" : null,
    (await firmCalendarSettings(ctx)) ? "yes" : null,
  ];
}

describe("pickMicrosoft365Connector", () => {
  it("uses the enabled default connector, even when another is enabled", async () => {
    const ctx = await workspaceWith("pick-default", [{ name: "Other", isDefault: false }, { name: "Main", isDefault: true }]);
    expect(await everyFeatureUses(ctx)).toEqual(["Main", "yes", "yes", "yes", "yes"]);
  });

  it("uses the only enabled connector when it is not the default", async () => {
    const ctx = await workspaceWith("pick-only", [{ name: "Only", isDefault: false }, { name: "Off", isDefault: false, status: "DISABLED" }]);
    expect(await everyFeatureUses(ctx)).toEqual(["Only", "yes", "yes", "yes", "yes"]);
  });

  it("uses none when two are enabled and neither is the default", async () => {
    const ctx = await workspaceWith("pick-two", [{ name: "A", isDefault: false }, { name: "B", isDefault: false }]);
    expect(await everyFeatureUses(ctx)).toEqual([null, null, null, null, null]);
  });

  it("uses none when the default one is switched off and another is on", async () => {
    const ctx = await workspaceWith("pick-off", [{ name: "Off default", isDefault: true, status: "DISABLED" }, { name: "A", isDefault: false }, { name: "B", isDefault: false }]);
    expect(await everyFeatureUses(ctx)).toEqual([null, null, null, null, null]);
  });
});
