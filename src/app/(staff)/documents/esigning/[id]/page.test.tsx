import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

const world = vi.hoisted(() => ({ envelope: {} as Record<string, unknown>, transport: "smtp" }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "w1" }) }));
vi.mock("@/lib/workspace/get-workspace-firm", () => ({ getWorkspaceFirm: async () => ({ name: "Kopi Corporate Services" }) }));
vi.mock("@/lib/mail/resolve-mail-transport", () => ({ resolveMailTransport: async () => ({ kind: world.transport }) }));
vi.mock("@/server/esigning/get-envelope", () => ({ getEnvelope: async () => world.envelope }));
vi.mock("@/server/sharepoint/filing/list-envelope-filings", () => ({ listEnvelopeFilings: async () => [] }));
vi.mock("@/server/sharepoint/load-sharepoint-connector", () => ({ loadSharePointConnector: async () => null }));
vi.mock("@/components/score/HandToScoreSlot", () => ({ HandToScoreSlot: () => null }));
vi.mock("@/components/score/ScoreWorkingSlot", () => ({ ScoreWorkingSlot: () => null }));
vi.mock("./_components/AuditTrailCard", () => ({ AuditTrailCard: () => null }));
vi.mock("./_components/DeliveryRulesCard", () => ({ DeliveryRulesCard: () => null }));
vi.mock("./_components/SignerPreviewCard", () => ({ SignerPreviewCard: () => null }));
vi.mock("./_components/SignersCard", () => ({ SignersCard: () => null }));
vi.mock("./_components/SendReminderButton", () => ({ SendReminderButton: () => null }));
vi.mock("./_components/VoidEnvelopeForm", () => ({ VoidEnvelopeForm: () => null }));
vi.mock("./_components/DiscardDraftForm", () => ({ DiscardDraftForm: () => null }));
vi.mock("./_components/SendEnvelopeButton", () => ({ SendEnvelopeButton: () => null }));
vi.mock("./_components/CopyLinkButton", () => ({ CopyLinkButton: ({ name }: { name: string }) => <i>header copy for {name}</i> }));
vi.mock("./_components/SigningLinksCard", () => ({ SigningLinksCard: ({ deliveryMethod }: { deliveryMethod: string }) => <i>links card by {deliveryMethod}</i> }));
vi.mock("./_components/EnvelopeMoreMenu", () => ({ EnvelopeMoreMenu: ({ deliveryMethod }: { deliveryMethod: string }) => <i>menu by {deliveryMethod}</i> }));

const MEI = { id: "a", name: "Mei Ling Tan", type: "SIGNER", status: "NOTIFIED", linkAvailable: true, sessionVersion: 0, email: "a@kopi.example", accessCodeLocked: false };
const AHMAD = { ...MEI, id: "b", name: "Ahmad Faiz" };
const AHMAD_QUEUED = { ...AHMAD, status: "QUEUED", linkAvailable: false };
const SENT = {
  id: "e1", status: "SENT", deliveryMethod: "EMAIL", signingOrder: "PARALLEL", displayTitle: "Share transfer", companyName: null,
  sentAt: null, expiresAt: null, recipients: [MEI, AHMAD_QUEUED], artifacts: [],
};
const render = async () => renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "e1" }), searchParams: Promise.resolve({}) }));

describe("the envelope page's signing links", () => {
  beforeEach(() => {
    world.transport = "smtp";
    world.envelope = SENT;
  });

  it("shows the card on a live email envelope and names the one waiting signer in the header", async () => {
    const html = await render();
    expect(html).toContain("links card by EMAIL");
    expect(html).toContain("header copy for Mei Ling Tan");
    expect(html).toContain("menu by EMAIL");
  });

  it("drops the header button when two signers are waiting", async () => {
    world.envelope = { ...SENT, recipients: [MEI, AHMAD] };
    expect(await render()).not.toContain("header copy for");
  });

  it("words the card and menu as hand-over when mail only goes to the local outbox", async () => {
    world.transport = "outbox";
    const html = await render();
    expect(html).toContain("links card by SHARE_LINK");
    expect(html).toContain("menu by SHARE_LINK");
  });

  it("shows neither card nor header button on a completed envelope", async () => {
    world.envelope = { ...SENT, status: "COMPLETED", recipients: [{ ...MEI, status: "SIGNED" }] };
    const html = await render();
    expect(html).not.toContain("links card");
    expect(html).not.toContain("header copy for");
  });
});
