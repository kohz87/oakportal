import { describe, expect, it, vi } from "vitest";
import { validateEnvelopeForSend } from "./validate-envelope-for-send";

const h = vi.hoisted(() => {
  const many = (rows: unknown[]) => ({ findMany: vi.fn(async () => rows) });
  return {
    db: {
      company: { findFirst: vi.fn(async () => ({ name: "한빛 Holdings" })) },
      esigningEnvelopeDocument: many([{ id: "d1", fileName: "Agreement.pdf" }]),
      esigningEnvelopeRecipient: many([
        { id: "r1", name: "Ann Lee", type: "SIGNER", email: "ann@example.test", role: "대표", requiresAccessCode: false, signingOrder: null, signingGroup: null },
      ]),
      esigningRecipientDocument: many([{ recipientId: "r1", documentId: "d1" }]),
      esigningEnvelopeEvent: many([]),
      esigningDocumentFieldDefinition: many([{ recipientId: "r1", documentId: "d1", type: "SIGNATURE" }]),
    },
  };
});

vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: vi.fn(async () => undefined) }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => h.db }));
vi.mock("./anchors/find-scope-line-warnings", () => ({ findScopeLineWarnings: async () => [] }));
vi.mock("./anchors/find-unsigned-block-warnings", () => ({ findUnsignedBlockWarnings: async () => [] }));
vi.mock("./anchors/find-unsure-signers", () => ({ findUnsureSigners: async () => [] }));
vi.mock("./load-envelope", () => ({
  loadEnvelope: async () => ({ id: "e1", status: "DRAFT", signingOrder: "PARALLEL", deliveryMethod: "EMAIL", title: "Envelope 😀", companyId: "c1" }),
}));

describe("validateEnvelopeForSend", () => {
  it("warns about the title, company and role that cannot be printed, without blocking the send", async () => {
    const check = await validateEnvelopeForSend({ workspaceId: "w1" } as never, { envelopeId: "11111111-1111-4111-8111-111111111111" });
    expect(check.ok).toBe(true);
    expect(check.problems).toEqual([]);
    expect(check.warnings.map((w) => w.split(" ")[0])).toEqual(["Envelope", "Company", "Role"]);
  });
});
