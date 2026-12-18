import { beforeEach, describe, expect, it, vi } from "vitest";

const apply = vi.fn();
const loadCreated = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/intake/accept-and-apply-proposal", () => ({ acceptAndApplyProposal: (...args: unknown[]) => apply(...args) }));
vi.mock("@/server/intake/load-created-company", () => ({ loadCreatedCompany: (...args: unknown[]) => loadCreated(...args) }));

import { acceptAndApplyAction } from "./accept-and-apply-action";

beforeEach(() => {
  vi.clearAllMocks();
  apply.mockResolvedValue({ outcome: "APPLIED", applied: 1, failures: [] });
});

describe("acceptAndApplyAction", () => {
  it("returns the new company so the screen can open it", async () => {
    loadCreated.mockResolvedValue({ companyId: "c1", filed: true });
    expect(await acceptAndApplyAction("p1", ["f1"])).toEqual({ ok: true, message: undefined, companyId: "c1" });
  });
  it("says so when the BizFile could not be filed under the new company", async () => {
    loadCreated.mockResolvedValue({ companyId: "c1", filed: false });
    const result = await acceptAndApplyAction("p1", ["f1"]);
    expect(result).toMatchObject({ ok: true, companyId: "c1" });
    expect(result.ok && result.message).toContain("could not be filed under it");
  });
  it("returns no company for an item that did not create one", async () => {
    loadCreated.mockResolvedValue(null);
    expect(await acceptAndApplyAction("p1", ["f1"])).toEqual({ ok: true, message: undefined, companyId: undefined });
  });
});
