import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

const state = vi.hoisted(() => ({ envelope: {} as Record<string, unknown> }));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
  useRouter: () => ({}),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "w1" }) }));
vi.mock("@/lib/workspace/get-workspace-firm", () => ({ getWorkspaceFirm: async () => ({ name: "Firm" }) }));
vi.mock("@/server/esigning/get-envelope", () => ({ getEnvelope: async () => state.envelope }));
vi.mock("@/server/sharepoint/filing/list-envelope-filings", () => ({ listEnvelopeFilings: async () => [] }));
vi.mock("@/server/sharepoint/load-sharepoint-connector", () => ({ loadSharePointConnector: async () => null }));
vi.mock("@/components/score/HandToScoreSlot", () => ({ HandToScoreSlot: () => null }));
vi.mock("@/components/score/ScoreWorkingSlot", () => ({ ScoreWorkingSlot: () => null }));
vi.mock("./_components/AuditTrailCard", () => ({ AuditTrailCard: () => null }));
vi.mock("./_components/DeliveryRulesCard", () => ({ DeliveryRulesCard: () => null }));
vi.mock("./_components/EmailFailedNotice", () => ({ EmailFailedNotice: () => null }));
vi.mock("./_components/EnvelopeMoreMenu", () => ({ EnvelopeMoreMenu: () => null }));
vi.mock("./_components/CopyLinkButton", () => ({ CopyLinkButton: () => null }));
vi.mock("./_components/SendReminderButton", () => ({ SendReminderButton: () => null }));
vi.mock("./_components/DiscardDraftForm", () => ({ DiscardDraftForm: () => null }));
vi.mock("./_components/SendEnvelopeButton", () => ({ SendEnvelopeButton: () => null }));
vi.mock("./_components/SignerPreviewCard", () => ({ SignerPreviewCard: () => null }));
vi.mock("./_components/SignersCard", () => ({ SignersCard: () => null }));
vi.mock("./_components/SigningLinksCard", () => ({ SigningLinksCard: () => null }));
vi.mock("./_components/VoidEnvelopeForm", () => ({ VoidEnvelopeForm: () => null }));

const draft = {
  id: "e1",
  status: "DRAFT",
  displayTitle: "Loan agreement",
  companyId: null,
  companyName: null,
  signingOrder: "PARALLEL",
  sentAt: null,
  expiresAt: null,
  voidedAt: null,
  documents: [],
  recipients: [],
  artifacts: [],
  deliveryMethod: "SHARE_LINK",
};

async function render() {
  return renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "e1" }), searchParams: Promise.resolve({}) }));
}

beforeEach(() => {
  state.envelope = { ...draft };
});

describe("envelope page links into the wizard", () => {
  it("Continue editing on a draft returns to the envelope page", async () => {
    const html = await render();
    const href = /<a [^>]*href="([^"]*)"[^>]*>(?:<[^>]*>)*\s*Continue editing/.exec(html)?.[1];
    expect(href).toMatch(/back=%2Fdocuments%2Fesigning%2Fe1$/);
  });

  it("Start a new envelope on an expired envelope keeps its company and returns here", async () => {
    state.envelope = { ...draft, status: "EXPIRED", companyId: "c1", companyName: "Acme" };
    const html = await render();
    const href = /<a [^>]*href="([^"]*)"[^>]*>(?:<[^>]*>)*\s*Start a new envelope/.exec(html)?.[1];
    expect(href).toBe("/documents/esigning/new?company=c1&amp;back=%2Fdocuments%2Fesigning%2Fe1");
  });

  it("Start a new envelope on an ad hoc envelope says ad hoc, so the top-bar company is not used", async () => {
    state.envelope = { ...draft, status: "DECLINED" };
    const html = await render();
    const href = /<a [^>]*href="([^"]*)"[^>]*>(?:<[^>]*>)*\s*Start a new envelope/.exec(html)?.[1];
    expect(href).toBe("/documents/esigning/new?company=none&amp;back=%2Fdocuments%2Fesigning%2Fe1");
  });
});
