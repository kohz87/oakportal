import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Page from "./page";

const h = vi.hoisted(() => ({ name: "" }));

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({ notFound: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "w1" }) }));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: vi.fn(async () => undefined) }));
vi.mock("@/lib/workspace/get-workspace-firm", () => ({ getWorkspaceFirm: async () => ({ name: "Sample Firm" }) }));
vi.mock("@/server/sharepoint/filing/list-envelope-filings", () => ({ listEnvelopeFilings: async () => [] }));
vi.mock("@/server/sharepoint/load-sharepoint-connector", () => ({ loadSharePointConnector: async () => null }));
vi.mock("@/server/esigning/get-envelope", () => ({
  getEnvelope: async () => ({
    id: "11111111-1111-4111-8111-111111111111",
    status: "DRAFT",
    displayTitle: "Sample",
    signingOrder: "PARALLEL",
    deliveryMethod: "EMAIL",
    companyName: null,
    sentAt: null,
    expiresAt: null,
    recipients: [{ id: "r1", name: h.name, type: "SIGNER", status: "QUEUED" }],
    documents: [{ id: "d1" }],
    artifacts: [],
  }),
}));
vi.mock("@/server/esigning/load-envelope", () => ({
  loadEnvelope: async () => ({ id: "e1", status: "DRAFT", signingOrder: "PARALLEL", deliveryMethod: "EMAIL", title: "Sample", companyId: null }),
}));
vi.mock("@/lib/db/scoped", () => {
  const many = (rows: () => unknown[]) => ({ findMany: async () => rows() });
  return {
    getScopedDb: () => ({
      esigningEnvelopeDocument: many(() => [{ id: "d1", fileName: "Agreement.pdf" }]),
      esigningEnvelopeRecipient: many(() => [{ id: "r1", name: h.name, type: "SIGNER", email: "a@example.test", role: null, signingOrder: null, signingGroup: null }]),
      esigningRecipientDocument: many(() => [{ recipientId: "r1", documentId: "d1" }]),
      esigningDocumentFieldDefinition: many(() => [{ recipientId: "r1", documentId: "d1", type: "SIGNATURE" }]),
    }),
  };
});
vi.mock("./actions/send-envelope-action", () => ({ sendEnvelopeAction: vi.fn() }));
vi.mock("../../../_shared/use-toasted-action", () => ({ useToastedAction: (action: unknown) => action }));
vi.mock("./_lib/draft-send-block", () => ({ draftSendBlock: () => null }));
vi.mock("./_lib/issued-menu-items", () => ({ issuedMenuItems: () => [] }));
vi.mock("./_components/AuditTrailCard", () => ({ AuditTrailCard: () => null }));
vi.mock("./_components/DeliveryRulesCard", () => ({ DeliveryRulesCard: () => null }));
vi.mock("./_components/EmailFailedNotice", () => ({ EmailFailedNotice: () => null }));
vi.mock("./_components/EnvelopeMoreMenu", () => ({ EnvelopeMoreMenu: () => null }));
vi.mock("./_components/DiscardDraftForm", () => ({ DiscardDraftForm: () => null }));
vi.mock("./_components/SignerPreviewCard", () => ({ SignerPreviewCard: () => null }));
vi.mock("./_components/SignersCard", () => ({ SignersCard: () => null }));
vi.mock("@/components/score/HandToScoreSlot", () => ({ HandToScoreSlot: () => null }));
vi.mock("@/components/score/ScoreWorkingSlot", () => ({ ScoreWorkingSlot: () => null }));

const render = async (name: string) => {
  h.name = name;
  return renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "e1" }), searchParams: Promise.resolve({}) }));
};

describe("a draft envelope's page", () => {
  it("warns about a name that cannot be printed and keeps Send enabled", async () => {
    const html = await render("김민준");
    expect(html).toContain("Check before sending");
    expect(html).toContain("김민준");
    expect(html).toContain("Send for signing");
    expect(html).not.toContain("disabled");
  });

  it("shows no warning for a supported name", async () => {
    expect(await render("محمد علي")).not.toContain("Check before sending");
  });
});
