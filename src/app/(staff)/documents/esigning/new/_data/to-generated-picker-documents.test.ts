import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import type { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { toGeneratedPickerDocuments } from "./to-generated-picker-documents";

type GeneratedRow = Awaited<ReturnType<typeof listGeneratedDocuments>>[number];

// The company table answers only for the company in "liveIds"; any other company is treated as deleted.
const { liveIds, findMany } = vi.hoisted(() => {
  const ids = new Set<string>();
  return { liveIds: ids, findMany: vi.fn(async () => [...ids].map((id) => ({ id }))) };
});
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ company: { findMany } }) }));

const ctx = { userId: "u1", workspaceId: "w1", roleId: null, actor: "person", channel: "portal" } as Ctx;

function row(overrides: Partial<GeneratedRow>): GeneratedRow {
  return { id: "g1", title: "ZZ UX TEST Engagement letter", status: "FINALIZED", companyId: "c1", companyName: "ZZ UX TEST Pte. Ltd.", ...overrides } as unknown as GeneratedRow;
}

describe("toGeneratedPickerDocuments", () => {
  beforeEach(() => {
    liveIds.clear();
    findMany.mockClear();
  });

  it("drops the company link when the company has been deleted", async () => {
    const [document] = await toGeneratedPickerDocuments(ctx, [row({ companyId: "gone" })]);
    expect(document.companyId).toBeNull();
    expect(document.companyName).toBe("ZZ UX TEST Pte. Ltd.");
  });

  it("keeps the company link of a live company", async () => {
    liveIds.add("c1");
    const [document] = await toGeneratedPickerDocuments(ctx, [row({})]);
    expect(document.companyId).toBe("c1");
    expect(document.detail).not.toBe("");
  });

  it("says why a draft cannot be added yet, and a finalised document can be", async () => {
    liveIds.add("c1");
    const [draft, final] = await toGeneratedPickerDocuments(ctx, [row({ id: "g2", status: "DRAFT" }), row({ id: "g3" })]);
    expect(draft.blockedReason).toBe("Finalise this document before sending it for signing.");
    expect(final.blockedReason).toBeNull();
  });

  it("asks the database only about companies named by the rows, and not at all when there are none", async () => {
    await toGeneratedPickerDocuments(ctx, [row({ companyId: null })]);
    expect(findMany).not.toHaveBeenCalled();
  });
});
