import { beforeEach, describe, expect, it, vi } from "vitest";

const extract = vi.fn();
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "w1" }) }));
vi.mock("@/server/vault/financial/extract-financial-document", () => ({ extractFinancialDocument: (...args: unknown[]) => extract(...args) }));
vi.mock("../_lib/revalidate-vault", () => ({ revalidateVault: vi.fn() }));

import { readFinancialAction } from "./read-financial-action";

beforeEach(() => vi.clearAllMocks());

describe("readFinancialAction", () => {
  it("says no connector is set up when there is none", async () => {
    extract.mockResolvedValue({ status: "NOT_CONFIGURED" });
    const result = await readFinancialAction({ documentId: "d1" });
    expect(result).toEqual({ ok: false, message: expect.stringContaining("No AI connector is set up") });
  });

  it("says to choose a default when several AI connectors are on and none is the default", async () => {
    extract.mockResolvedValue({ status: "NOT_CONFIGURED", needsDefault: true });
    const result = await readFinancialAction({ documentId: "d1" });
    expect(result.message).toContain("none is the default");
    expect(result.message).toContain("Make default");
    expect(result.message).not.toContain("No AI connector is set up");
  });
});
