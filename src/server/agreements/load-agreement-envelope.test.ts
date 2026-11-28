import { describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const { hasPermission, getScopedDb } = vi.hoisted(() => ({
  hasPermission: vi.fn(),
  getScopedDb: vi.fn(() => {
    throw new Error("the database must not be read without e-signing read");
  }),
}));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb }));

import { loadAgreementEnvelope } from "./load-agreement-envelope";

const ctx: Ctx = { userId: "u1", workspaceId: "w1", roleId: "r1", actor: "person", channel: "portal" };

describe("loadAgreementEnvelope", () => {
  it("shows no envelope or signer names to someone without e-signing read", async () => {
    hasPermission.mockResolvedValue(false);
    expect(await loadAgreementEnvelope(ctx, "doc1")).toBeNull();
    expect(hasPermission).toHaveBeenCalledWith(ctx, "esigning", "read");
    expect(getScopedDb).not.toHaveBeenCalled();
  });
});
