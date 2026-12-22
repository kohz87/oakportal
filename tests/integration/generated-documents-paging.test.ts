import "./load-test-env";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { countListedGeneratedDocuments } from "@/server/generation/count-listed-generated-documents";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { makeVaultUser } from "./helpers/make-vault-user";

// Seven documents made in the same instant (only the id tells them apart): titles Delta, Alpha, Echo, Bravo, Charlie, Foxtrot, Golf.
async function sevenDocuments() {
  const user = await makeVaultUser("gen-page", [["generation", "READ"], ["companies", "READ"]] as never);
  const at = new Date("2026-12-01T02:00:00Z");
  const titles = ["Delta", "Alpha", "Echo", "Bravo", "Charlie", "Foxtrot", "Golf"];
  await db.generatedDocument.createMany({ data: titles.map((title, i) => ({ workspaceId: user.workspaceId, title: "ZZ UX TEST " + title, content: "x", createdById: user.userId, updatedAt: at, status: i < 3 ? ("FINALIZED" as const) : ("DRAFT" as const) })) });
  return user.ctx;
}

describe("generated documents paging", () => {
  it("pages the list with no document repeated or missing when they tie on time, and counts all of them", async () => {
    const ctx = await sevenDocuments();
    const pages = [];
    for (const page of [1, 2, 3]) pages.push(await listGeneratedDocuments(ctx, { page, limit: 3 }));
    const ids = pages.flat().map((row) => row.id);
    expect(ids).toHaveLength(7);
    expect(new Set(ids).size).toBe(7);
    expect(await countListedGeneratedDocuments(ctx, {})).toBe(7);
  });
  it("sorts the whole list before cutting a page", async () => {
    const ctx = await sevenDocuments();
    const sort = { key: "title", dir: "asc" } as const;
    const second = await listGeneratedDocuments(ctx, { page: 2, limit: 3, sort });
    expect(second.map((row) => row.title)).toEqual(["ZZ UX TEST Delta", "ZZ UX TEST Echo", "ZZ UX TEST Foxtrot"]);
    const last = await listGeneratedDocuments(ctx, { page: 3, limit: 3, sort: { key: "title", dir: "desc" } });
    expect(last.map((row) => row.title)).toEqual(["ZZ UX TEST Alpha"]);
  });
  it("sorts status by the word shown, then keeps the list's order among equals", async () => {
    const ctx = await sevenDocuments();
    const rows = await listGeneratedDocuments(ctx, { page: 1, limit: 7, sort: { key: "status", dir: "asc" } });
    expect(rows.map((row) => row.status)).toEqual(["DRAFT", "DRAFT", "DRAFT", "DRAFT", "FINALIZED", "FINALIZED", "FINALIZED"]);
  });
});
