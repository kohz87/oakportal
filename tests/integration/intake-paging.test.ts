import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { listIntakeItems } from "@/server/intake/list-intake-items";
import { makeVaultUser } from "./helpers/make-vault-user";

// Seven pending items made in the same instant (only the id tells them apart): five from forms, two from email.
async function sevenItems() {
  const user = await makeVaultUser("intake-page", [["intake", "READ"], ["companies", "READ"]] as never);
  const createdAt = new Date("2026-12-01T02:00:00Z");
  await db.proposal.createMany({
    data: Array.from({ length: 7 }, (_, i) => ({
      workspaceId: user.workspaceId,
      createdAt,
      source: i < 5 ? ("FORM" as const) : ("EMAIL" as const),
      sourceKind: i < 5 ? ("FORM" as const) : ("EMAIL" as const),
      sourceName: "ZZ UX TEST source",
      resource: "forms",
      title: "ZZ UX TEST item " + i,
      changes: { flags: [] },
    })),
  });
  return user.ctx;
}

describe("intake inbox paging", () => {
  it("pages one source with no item repeated or missing, and counts every source whatever the page", async () => {
    const ctx = await sevenItems();
    const first = await listIntakeItems(ctx, { kind: "FORM", limit: 2, page: 1 });
    const second = await listIntakeItems(ctx, { kind: "FORM", limit: 2, page: 2 });
    const third = await listIntakeItems(ctx, { kind: "FORM", limit: 2, page: 3 });
    const ids = [...first.items, ...second.items, ...third.items].map((item) => item.id);
    expect(ids).toHaveLength(5);
    expect(new Set(ids).size).toBe(5);
    expect(first.total).toBe(5);
    expect(first.counts).toMatchObject({ ALL: 7, FORM: 5, EMAIL: 2 });
  });
  it("reads the last page for a page past the end", async () => {
    const ctx = await sevenItems();
    const view = await listIntakeItems(ctx, { limit: 3, page: 99 });
    expect(view.page).toBe(3);
    expect(view.items).toHaveLength(1);
  });
  it("opens the page that holds a linked item when no page is given, and keeps a page that is given", async () => {
    const ctx = await sevenItems();
    const all = await listIntakeItems(ctx, { limit: 3, page: 1 });
    const last = await listIntakeItems(ctx, { limit: 3, page: 3 });
    const target = last.items[0]!.id;
    expect(all.items.map((item) => item.id)).not.toContain(target);
    expect((await listIntakeItems(ctx, { limit: 3, focusId: target })).page).toBe(3);
    expect((await listIntakeItems(ctx, { limit: 3, page: 1, focusId: target })).page).toBe(1);
  });
  it("lists everything when no limit is given, as the agent tool reads it", async () => {
    const ctx = await sevenItems();
    expect((await listIntakeItems(ctx, {})).items).toHaveLength(7);
  });
});
