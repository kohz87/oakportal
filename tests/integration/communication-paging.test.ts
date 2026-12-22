import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { loadCommunicationPage } from "../../src/app/(staff)/communication/_lib/load-communication-page";
import { countCommunications } from "@/server/communication/count-communications";
import { listCommunications } from "@/server/communication/list-communications";
import { makeVaultUser } from "./helpers/make-vault-user";

// Seven logged calls made in the same instant (only the id tells them apart), for companies named so that their order is not the order made.
async function sevenCalls() {
  const user = await makeVaultUser("comm-page", [["communication", "READ"], ["companies", "READ"]] as never);
  const names = ["Delta", "Alpha", "Echo", "Bravo", "Charlie", "Foxtrot", "Golf"];
  const sentAt = new Date("2026-12-01T02:00:00Z");
  for (const [i, name] of names.entries()) {
    const company = await db.company.create({ data: { workspaceId: user.workspaceId, uen: "2026000" + i + "Z", name: "ZZ UX TEST " + name } });
    await db.communication.create({ data: { workspaceId: user.workspaceId, companyId: company.id, direction: "OUTBOUND", channel: "CALL", subject: "Call " + name, body: "x", sentAt } });
  }
  return user.ctx;
}

describe("communication paging", () => {
  it("pages the list with no entry repeated or missing when they tie on time, and counts all of them", async () => {
    const ctx = await sevenCalls();
    const pages = [];
    for (const page of [1, 2, 3]) pages.push(await listCommunications(ctx, { page, limit: 3 }));
    const ids = pages.flat().map((row) => row.id);
    expect(ids).toHaveLength(7);
    expect(new Set(ids).size).toBe(7);
    expect(await countCommunications(ctx, {})).toBe(7);
  });
  it("sorts the whole list by company name before cutting a page", async () => {
    const ctx = await sevenCalls();
    const second = await loadCommunicationPage(ctx, {}, { sort: { key: "companyName", dir: "asc" }, page: 2, size: 3 });
    expect(second.items.map((item) => item.subject)).toEqual(["Call Delta", "Call Echo", "Call Foxtrot"]);
    const last = await loadCommunicationPage(ctx, {}, { sort: { key: "companyName", dir: "desc" }, page: 3, size: 3 });
    expect(last.items.map((item) => item.subject)).toEqual(["Call Alpha"]);
  });
  it("reads the last page for a page past the end", async () => {
    const ctx = await sevenCalls();
    const view = await loadCommunicationPage(ctx, {}, { page: 99, size: 3 });
    expect(view.page).toBe(3);
    expect(view.items).toHaveLength(1);
  });
});
