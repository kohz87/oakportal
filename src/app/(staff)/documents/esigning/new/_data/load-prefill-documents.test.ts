import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { listVaultDocuments } from "@/server/vault/list-vault-documents";
import { loadPrefillDocuments } from "./load-prefill-documents";

// The two list services are stood in for: each answers one made-up row, and the company table is empty (no company is live).
vi.mock("@/server/vault/list-vault-documents", () => ({
  listVaultDocuments: vi.fn(async () => ({
    rows: [{ id: "d1", fileName: "ZZ UX TEST consent.pdf", originalFileName: "ZZ UX TEST consent.pdf", category: null, companyId: null, companyName: null, createdAt: new Date("2026-11-25T03:00:00Z") }],
    total: 1,
  })),
}));
vi.mock("@/server/generation/list-generated-documents", () => ({
  listGeneratedDocuments: vi.fn(async () => [{ id: "g1", title: "ZZ UX TEST letter", status: "FINALIZED", companyId: null, companyName: "" }]),
}));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ company: { findMany: async () => [] } }) }));

const ctx = { userId: "u1", workspaceId: "w1", roleId: null, actor: "person", channel: "portal" } as Ctx;

// A link names one document: the vault one wins when both are named, and nothing is read when neither is (or the ID is not usable).
describe("loadPrefillDocuments", () => {
  beforeEach(() => {
    vi.mocked(listVaultDocuments).mockClear();
    vi.mocked(listGeneratedDocuments).mockClear();
  });

  it("reads nothing when no document is named", async () => {
    expect(await loadPrefillDocuments(ctx, undefined, undefined)).toEqual({ vault: [], generated: [] });
    expect(listVaultDocuments).not.toHaveBeenCalled();
    expect(listGeneratedDocuments).not.toHaveBeenCalled();
  });

  it("reads only the vault document named", async () => {
    const rows = await loadPrefillDocuments(ctx, "d1", undefined);
    expect(listVaultDocuments).toHaveBeenCalledWith(ctx, { ids: ["d1"], limit: 1 });
    expect(listGeneratedDocuments).not.toHaveBeenCalled();
    expect(rows.vault.map((row) => row.id)).toEqual(["d1"]);
    expect(rows.generated).toEqual([]);
  });

  it("reads only the generated document named", async () => {
    const rows = await loadPrefillDocuments(ctx, undefined, "g1");
    expect(listGeneratedDocuments).toHaveBeenCalledWith(ctx, { ids: ["g1"] });
    expect(listVaultDocuments).not.toHaveBeenCalled();
    expect(rows.generated.map((row) => row.id)).toEqual(["g1"]);
    expect(rows.vault).toEqual([]);
  });

  it("gives the vault document when both are named", async () => {
    await loadPrefillDocuments(ctx, "d1", "g1");
    expect(listVaultDocuments).toHaveBeenCalledTimes(1);
    expect(listGeneratedDocuments).not.toHaveBeenCalled();
  });

  it("reads nothing for an ID that is not usable", async () => {
    expect(await loadPrefillDocuments(ctx, "   ", undefined)).toEqual({ vault: [], generated: [] });
    expect(listVaultDocuments).not.toHaveBeenCalled();
  });

  it("treats an ID longer than the services take as not found, without asking them", async () => {
    for (const long of [loadPrefillDocuments(ctx, "x".repeat(80), undefined), loadPrefillDocuments(ctx, undefined, "x".repeat(80))]) {
      expect(await long).toEqual({ vault: [], generated: [] });
    }
    expect(listVaultDocuments).not.toHaveBeenCalled();
    expect(listGeneratedDocuments).not.toHaveBeenCalled();
  });
});
