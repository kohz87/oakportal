import { describe, expect, it, vi } from "vitest";
import { prepareAgentEnvelope } from "./prepare-agent-envelope";

vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: vi.fn() }));
vi.mock("@/lib/validation/parse-or-throw", () => ({ parseOrThrow: (_schema: unknown, input: unknown) => input }));
vi.mock("@/server/communication/resolve-client-email-recipients", () => ({
  resolveClientEmailRecipients: async () => ({ recipients: [{ contactId: "k1", name: "김민준", email: "민@example.test" }] }),
}));
vi.mock("./load-agent-envelope-sources", () => ({ loadAgentEnvelopeSources: async () => [{ name: "Agreement", source: {} }] }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({}) }));
vi.mock("./made-documents-of", () => ({ madeDocumentsOf: async () => [] }));
vi.mock("./assert-in-no-other-draft", () => ({ assertInNoOtherDraft: async () => {} }));
vi.mock("./create-envelope-draft", () => ({ createEnvelopeDraft: async () => ({ envelopeId: "11111111-1111-4111-8111-111111111111" }) }));
vi.mock("./set-envelope-delivery", () => ({ setEnvelopeDelivery: vi.fn() }));
vi.mock("./add-envelope-document", () => ({ addEnvelopeDocument: async () => ({ envelopeDocumentId: "d1" }) }));
vi.mock("./set-envelope-recipients", () => ({ setEnvelopeRecipients: vi.fn() }));
vi.mock("./auto-place-signature-fields", () => ({ autoPlaceSignatureFields: vi.fn() }));
vi.mock("./load-draft-cc", () => ({ loadDraftCc: async () => [] }));
vi.mock("./anchors/find-moved-page-warnings", () => ({ findMovedPageWarnings: async () => [] }));
vi.mock("./anchors/find-scope-line-warnings", () => ({ findScopeLineWarnings: async () => [] }));
vi.mock("./anchors/find-unsigned-block-warnings", () => ({ findUnsignedBlockWarnings: async () => [] }));
vi.mock("./load-envelope", () => ({ loadEnvelope: async () => ({ id: "e1" }) }));
vi.mock("./load-send-snapshot", () => ({
  loadSendSnapshot: async () => ({
    status: "DRAFT",
    signingOrder: "PARALLEL",
    deliveryMethod: "EMAIL",
    documents: [{ id: "d1", fileName: "Agreement.pdf" }],
    recipients: [{ id: "r1", name: "김민준", type: "SIGNER", email: "민@example.test", signingOrder: null, signingGroup: null }],
    fields: [{ recipientId: "r1", documentId: "d1", type: "SIGNATURE" }],
  }),
}));

describe("prepareAgentEnvelope", () => {
  it("returns the print warnings to the agent, without any email address", async () => {
    const input = { companyId: "c1", documents: [], signerContactIds: ["k1"] };
    const prepared = await prepareAgentEnvelope({ workspaceId: "w1" } as never, input);
    expect(prepared.sendWarnings).toEqual([expect.stringContaining('Name "김민준"')]);
    expect(prepared.sendWarnings.join()).not.toContain("@");
  });
});
