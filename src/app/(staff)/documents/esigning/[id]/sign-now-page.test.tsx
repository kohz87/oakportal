import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SelfSign } from "@/server/esigning/load-self-sign";
import Page from "./page";

// The envelope page's sign-now wiring. Loaders and the heavy child cards are mocked; the notice and the prompt are replaced
// by markers so the test can read what the page passed them. Made-up envelope and names only.
const mocks = vi.hoisted(() => ({
  loadSelfSign: vi.fn(),
  getEnvelope: vi.fn(),
}));

vi.mock("@/server/sharepoint/load-clients-folder-name", () => ({ loadClientsFolderName: async () => "Clients" }));
vi.mock("next/navigation", () => ({ notFound: vi.fn(), redirect: vi.fn() }));
vi.mock("@/lib/auth/require-ctx", () => ({
  requireCtx: vi.fn(async () => ({ userId: "zzUserMei", workspaceId: "zzWs", roleId: null, actor: "person", channel: "portal" })),
}));
vi.mock("@/server/esigning/load-self-sign", () => ({ loadSelfSign: mocks.loadSelfSign }));
vi.mock("@/server/esigning/get-envelope", () => ({ getEnvelope: mocks.getEnvelope }));
vi.mock("@/server/esigning/get-envelope-closure", () => ({ getEnvelopeClosure: vi.fn(async () => null) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: vi.fn(async () => false) }));
vi.mock("@/lib/workspace/load-user-emails", () => ({ loadUserEmails: async () => new Map() }));
vi.mock("@/lib/workspace/load-user-names", () => ({ loadUserNames: vi.fn(async () => new Map()) }));
vi.mock("@/server/esigning/load-next-reminder", () => ({ loadNextReminder: vi.fn(async () => null) }));
vi.mock("@/server/sharepoint/filing/list-envelope-filings", () => ({ listEnvelopeFilings: vi.fn(async () => []) }));
vi.mock("@/server/sharepoint/load-sharepoint-connector", () => ({ loadSharePointConnector: vi.fn(async () => null) }));
vi.mock("@/lib/mail/resolve-mail-transport", () => ({ resolveMailTransport: vi.fn(async () => null) }));
vi.mock("@/components/score/HandToScoreSlot", () => ({ HandToScoreSlot: () => null }));
vi.mock("@/components/score/ScoreWorkingSlot", () => ({ ScoreWorkingSlot: () => null }));
vi.mock("./_components/AuditTrailCard", () => ({ AuditTrailCard: () => null }));
vi.mock("./_components/ClosedNotice", () => ({ ClosedNotice: () => null }));
vi.mock("./_components/CopyAsDraftButton", () => ({ CopyAsDraftButton: () => null }));
vi.mock("./_components/DeliveryRulesCard", () => ({ DeliveryRulesCard: () => null }));
vi.mock("./_components/DistributionCard", () => ({ DistributionCard: () => null }));
vi.mock("./_components/DocumentsCard", () => ({ DocumentsCard: () => null }));
vi.mock("./_components/EmailFailedNotice", () => ({ EmailFailedNotice: () => null }));
vi.mock("./_components/EnvelopeMoreMenu", () => ({ EnvelopeMoreMenu: () => null }));
vi.mock("./_components/ScheduleCard", () => ({ ScheduleCard: () => null }));
vi.mock("./_components/SendReminderButton", () => ({ SendReminderButton: () => null }));
vi.mock("./_components/SignersCard", () => ({ SignersCard: () => null }));
vi.mock("./_components/SummaryCard", () => ({ SummaryCard: () => null }));
vi.mock("./_components/VoidEnvelopeForm", () => ({ VoidEnvelopeForm: () => null }));
vi.mock("./_components/SignNowNotice", async () => {
  const React = await import("react");
  return { SignNowNotice: () => React.createElement("div", { "data-marker": "notice" }) };
});
vi.mock("./_components/SignNowPrompt", async () => {
  const React = await import("react");
  return {
    SignNowPrompt: ({ closeHref }: { closeHref: string }) => React.createElement("div", { "data-marker": "prompt", "data-close": closeHref }),
  };
});

const self: SelfSign = { recipientId: "zzRecipientA", signatureBoxes: 1, initialsBoxes: 0, hasSignature: true, hasInitials: false, canUseSaved: true };
const envelope = {
  id: "zzEnvelope1",
  status: "SENT",
  displayTitle: "ZZ UX TEST Share transfer",
  sentAt: new Date("2026-12-17T01:00:00Z"),
  completedAt: null,
  recipients: [],
  events: [],
  deliveryMethod: "SHARE_LINK",
  companyName: "ZZ UX TEST Holdings",
  signingOrder: "SEQUENTIAL",
  expiresAt: null,
  signers: [],
};

const render = async (search: Record<string, string>) =>
  renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "zzEnvelope1" }), searchParams: Promise.resolve(search) }));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getEnvelope.mockResolvedValue(envelope);
});

describe("envelope page sign-now wiring", () => {
  it("shows the notice when the signed-in person may sign now, and none when not", async () => {
    mocks.loadSelfSign.mockResolvedValueOnce(self);
    expect((await render({})).includes('data-marker="notice"')).toBe(true);
    mocks.loadSelfSign.mockResolvedValueOnce(null);
    expect((await render({})).includes('data-marker="notice"')).toBe(false);
  });

  it("shows the prompt only straight after a send", async () => {
    mocks.loadSelfSign.mockResolvedValue(self);
    expect((await render({})).includes('data-marker="prompt"')).toBe(false);
    expect((await render({ sent: "1" })).includes('data-marker="prompt"')).toBe(true);
  });

  it("keeps back and the email flags in the close address, and drops sent", async () => {
    mocks.loadSelfSign.mockResolvedValue(self);
    const markup = await render({ sent: "1", back: "list", emailFailed: "1" });
    const close = markup.match(/data-close="([^"]*)"/)?.[1] ?? "";
    expect(close.includes("back=list")).toBe(true);
    expect(close.includes("emailFailed=1")).toBe(true);
    expect(close.includes("sent=")).toBe(false);
  });

  it("still renders the page when the self-sign check throws", async () => {
    mocks.loadSelfSign.mockRejectedValueOnce(new Error("made-up failure"));
    expect((await render({})).length > 0).toBe(true);
  });
});
