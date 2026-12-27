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

  it("says whether each signer has a link without passing the stored token on", async () => {
    hasPermission.mockResolvedValue(true);
    const signer = { id: "r1", name: "Mei Ling Tan", status: "NOTIFIED", viewedAt: null };
    getScopedDb.mockReturnValueOnce({
      esigningEnvelopeDocument: { findMany: async () => [{ envelopeId: "e1" }] },
      esigningEnvelope: { findMany: async () => [{ id: "e1", title: "Letter", status: "SENT", deliveryMethod: "SHARE_LINK", expiresAt: null, completedAt: null, createdAt: new Date() }] },
      serviceAgreement: { findFirst: async () => null },
      esigningEnvelopeRecipient: { findMany: async () => [{ ...signer, accessTokenEncrypted: "made-up-cipher" }] },
      esigningEnvelopeEvent: { findMany: async () => [{ action: "EMAIL_FAILED", recipientId: "r1", metadata: null }] },
    } as never);
    const view = await loadAgreementEnvelope(ctx, "doc1");
    expect(view?.signers).toEqual([{ ...signer, linkAvailable: true }]);
    expect(view?.deliveryMethod).toBe("SHARE_LINK");
    expect(view?.events).toMatchObject([{ action: "EMAIL_FAILED", recipientId: "r1" }]);
    expect(JSON.stringify(view)).not.toContain("made-up-cipher");
  });
});
