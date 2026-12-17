import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SignLinkPage from "./page";

// The signing page when the confirm screen was asked for but the saved signature cannot be read. Made-up values only.
const h = vi.hoisted(() => ({ specimen: vi.fn(), portal: null as { userId: string; mode: "auto" | "hand" } | null }));

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/workspace/get-workspace-firm", () => ({ getWorkspaceFirm: async () => ({ name: "ZZ UX TEST Firm" }) }));
vi.mock("@/components/public/PublicFooter", () => ({ PublicFooter: () => null }));
vi.mock("@/components/public/NotActiveCard", () => ({ NotActiveCard: () => null }));
vi.mock("./_lib/load-link-context", () => ({
  loadLinkContext: async () => ({
    ctx: { workspaceId: "zzWs" },
    envelopeId: "zzEnvelope",
    recipientId: "zzRecipient",
    accessVerified: true,
    portal: h.portal,
    session: { state: "consent", documents: [{ fileName: "ZZ UX TEST.pdf", fields: [{ id: "s1", type: "SIGNATURE", required: true }] }] },
    now: new Date("2026-12-17T02:00:00Z"),
  }),
}));
vi.mock("@/server/esigning/public/load-saved-specimen", () => ({ loadSavedSpecimen: h.specimen }));
vi.mock("@/server/esigning/public/load-draft-answers", () => ({ loadDraftAnswers: async () => ({ revision: 0, fields: {}, signature: "", initials: "" }) }));
vi.mock("@/server/esigning/public/load-signer-next-steps", () => ({ loadSignerNextSteps: async () => ({}) }));
vi.mock("@/server/esigning/public/load-signer-sender-name", () => ({ loadSignerSenderName: async () => null }));
vi.mock("@/server/esigning/public/load-other-signatures", () => ({ loadOtherSignatures: async () => [] }));
vi.mock("@/server/esigning/public/load-signer-finish", () => ({ loadSignerFinish: async () => null }));
vi.mock("./_components/SigningPageView", async () => {
  const { SIGNING_NOTICE_TEXT } = await import("./_lib/signing-notice");
  return { SigningPageView: ({ notice }: { notice: keyof typeof SIGNING_NOTICE_TEXT | null }) => <p>{notice ? SIGNING_NOTICE_TEXT[notice] : "no notice"}</p> };
});

const render = async (search: { auto?: string }) =>
  renderToStaticMarkup(await SignLinkPage({ params: Promise.resolve({ token: "made-up" }), searchParams: Promise.resolve(search) }));
const SORRY = "We couldn&#x27;t read your saved signature. Please sign by hand.";
const PICTURE = { dataUrl: "data:image/png;base64,ZZ", sha256: "zz" };

beforeEach(() => {
  h.portal = { userId: "zzUser", mode: "auto" };
  h.specimen.mockReset();
});

describe("signing page, confirm screen asked for", () => {
  it("says so when the saved picture cannot be read", async () => {
    h.specimen.mockResolvedValue({ signature: null, initials: null });
    expect(await render({ auto: "1" })).toContain(SORRY);
    h.specimen.mockRejectedValue(new Error("made-up failure"));
    expect(await render({ auto: "1" })).toContain(SORRY);
  });

  it("says nothing when it reads, when auto was not asked for, or without a hand-off session", async () => {
    h.specimen.mockResolvedValue({ signature: PICTURE, initials: null });
    expect(await render({ auto: "1" })).toContain("no notice");
    h.specimen.mockResolvedValue({ signature: null, initials: null });
    expect(await render({})).toContain("no notice");
    h.portal = null;
    expect(await render({ auto: "1" })).toContain("no notice");
  });
});
