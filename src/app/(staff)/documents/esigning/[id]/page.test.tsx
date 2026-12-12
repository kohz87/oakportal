import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

const world = vi.hoisted(() => ({ envelope: {} as Record<string, unknown>, transport: "smtp", name: "", canCreate: true, filings: [] as unknown[] }));

vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
  useRouter: () => ({}),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "w1" }) }));
vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: vi.fn(async () => undefined) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => world.canCreate }));
vi.mock("@/server/esigning/get-envelope-closure", () => ({
  getEnvelopeClosure: async () => {
    const status = world.envelope.status as string;
    return ["VOIDED", "DECLINED", "EXPIRED"].includes(status) ? { kind: status, at: null, actor: null, reason: null } : null;
  },
}));
vi.mock("./_components/CopyAsDraftButton", () => ({ CopyAsDraftButton: ({ envelopeId }: { envelopeId: string }) => <i>copy as new draft of {envelopeId}</i> }));
vi.mock("@/lib/workspace/get-workspace-firm", () => ({ getWorkspaceFirm: async () => ({ name: "Sample Firm" }) }));
vi.mock("@/lib/mail/resolve-mail-transport", () => ({ resolveMailTransport: async () => ({ kind: world.transport }) }));
vi.mock("@/server/sharepoint/filing/list-envelope-filings", () => ({ listEnvelopeFilings: async () => world.filings }));
vi.mock("../actions/retry-filing-action", () => ({ retryFilingAction: vi.fn() }));
vi.mock("../actions/resolve-filing-action", () => ({ resolveFilingAction: vi.fn() }));
vi.mock("@/server/sharepoint/load-sharepoint-connector", () => ({ loadSharePointConnector: async () => null }));
vi.mock("@/server/esigning/get-envelope", () => ({ getEnvelope: async () => world.envelope }));
vi.mock("@/server/esigning/load-envelope", () => ({
  loadEnvelope: async () => ({ id: "e1", status: "DRAFT", signingOrder: "PARALLEL", deliveryMethod: "EMAIL", title: "Sample", companyId: null }),
}));
vi.mock("@/lib/db/scoped", () => {
  const many = (rows: () => unknown[]) => ({ findMany: async () => rows() });
  return {
    getScopedDb: () => ({
      esigningEnvelopeDocument: many(() => [{ id: "d1", fileName: "Agreement.pdf" }]),
      esigningEnvelopeRecipient: many(() => [{ id: "r1", name: world.name, type: "SIGNER", email: "a@example.test", role: null, signingOrder: null, signingGroup: null }]),
      esigningRecipientDocument: many(() => [{ recipientId: "r1", documentId: "d1" }]),
      esigningDocumentFieldDefinition: many(() => [{ recipientId: "r1", documentId: "d1", type: "SIGNATURE" }]),
    }),
  };
});
vi.mock("./actions/send-envelope-action", () => ({ sendEnvelopeAction: vi.fn() }));
vi.mock("./actions/retry-completion-action", () => ({ retryCompletionAction: vi.fn() }));
vi.mock("../../../_shared/use-toasted-action", () => ({ useToastedAction: (action: unknown) => action }));
vi.mock("./_lib/draft-send-block", () => ({ draftSendBlock: () => null }));
vi.mock("./_lib/issued-menu-items", () => ({ issuedMenuItems: () => [] }));
vi.mock("@/components/score/HandToScoreSlot", () => ({ HandToScoreSlot: () => null }));
vi.mock("@/components/score/ScoreWorkingSlot", () => ({ ScoreWorkingSlot: () => null }));
vi.mock("./_components/AuditTrailCard", () => ({ AuditTrailCard: () => null }));
vi.mock("./_components/DeliveryRulesCard", () => ({ DeliveryRulesCard: () => null }));
vi.mock("./_components/SignerPreviewCard", () => ({ SignerPreviewCard: () => null }));
vi.mock("./_components/SignersCard", () => ({ SignersCard: () => null }));
vi.mock("./_components/SendReminderButton", () => ({ SendReminderButton: () => <i>reminder button</i> }));
vi.mock("./_components/VoidEnvelopeForm", () => ({ VoidEnvelopeForm: () => null }));
vi.mock("./_components/DiscardDraftForm", () => ({ DiscardDraftForm: () => null }));
vi.mock("./_components/CopyLinkButton", () => ({ CopyLinkButton: ({ name }: { name: string }) => <i>header copy for {name}</i> }));
vi.mock("./_components/SigningLinksCard", () => ({ SigningLinksCard: ({ deliveryMethod }: { deliveryMethod: string }) => <i>links card by {deliveryMethod}</i> }));
vi.mock("./_components/EnvelopeMoreMenu", () => ({ EnvelopeMoreMenu: ({ deliveryMethod }: { deliveryMethod: string }) => <i>menu by {deliveryMethod}</i> }));
vi.mock("./_components/EmailFailedNotice", () => ({ EmailFailedNotice: ({ notEmailedNames }: { notEmailedNames: string[] }) => <i>not emailed: {notEmailedNames.join()}</i> }));

const NO_COMPLETION = { documents: [] as { id: string; fileName: string; visibility: string }[], events: [], completionCopyEmails: [] as string[] };
const MEI = { id: "a", name: "Mei Ling Tan", type: "SIGNER", status: "NOTIFIED", linkAvailable: true, sessionVersion: 0, email: "a@kopi.example", accessCodeLocked: false, documentIds: [] as string[] };
const AHMAD = { ...MEI, id: "b", name: "Ahmad Faiz" };
const AHMAD_QUEUED = { ...AHMAD, status: "QUEUED", linkAvailable: false };
const SENT = {
  ...NO_COMPLETION,
  id: "e1", status: "SENT", deliveryMethod: "EMAIL", signingOrder: "PARALLEL", displayTitle: "Share transfer", companyName: null,
  sentAt: null, expiresAt: null, recipients: [MEI, AHMAD_QUEUED], artifacts: [],
};
const renderSent = async () => renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "e1" }), searchParams: Promise.resolve({}) }));

describe("the envelope page's signing links", () => {
  beforeEach(() => {
    world.transport = "smtp";
    world.envelope = SENT;
  });

  it("shows the card on a live email envelope and names the one waiting signer in the header", async () => {
    const html = await renderSent();
    expect(html).toContain("links card by EMAIL");
    expect(html).toContain("header copy for Mei Ling Tan");
    expect(html).toContain("menu by EMAIL");
  });

  it("has the reminder button only where a reminder would be emailed", async () => {
    expect(await renderSent()).toContain("reminder button");
    world.envelope = { ...SENT, deliveryMethod: "SHARE_LINK" };
    expect(await renderSent()).not.toContain("reminder button");
    world.envelope = SENT;
    world.transport = "outbox";
    expect(await renderSent()).not.toContain("reminder button");
  });

  it("names the waiting signers whose invitation never left", async () => {
    world.envelope = { ...SENT, events: [{ action: "EMAIL_FAILED", recipientId: MEI.id, mail: "invite", notEmailed: true }] };
    expect(await renderSent()).toContain("not emailed: Mei Ling Tan");
  });

  it("drops the header button when two signers are waiting", async () => {
    world.envelope = { ...SENT, recipients: [MEI, AHMAD] };
    expect(await renderSent()).not.toContain("header copy for");
  });

  it("words the card and menu as hand-over when mail only goes to the local outbox", async () => {
    world.transport = "outbox";
    const html = await renderSent();
    expect(html).toContain("links card by SHARE_LINK");
    expect(html).toContain("menu by SHARE_LINK");
  });

  it("shows neither card nor header button on a completed envelope", async () => {
    world.envelope = { ...SENT, status: "COMPLETED", recipients: [{ ...MEI, status: "SIGNED" }] };
    const html = await renderSent();
    expect(html).not.toContain("links card");
    expect(html).not.toContain("header copy for");
  });
});

describe("a draft envelope's page", () => {
  const renderDraft = async (name: string) => {
    world.name = name;
    world.envelope = {
      id: "11111111-1111-4111-8111-111111111111",
      status: "DRAFT",
      displayTitle: "Sample",
      signingOrder: "PARALLEL",
      deliveryMethod: "EMAIL",
      companyName: null,
      sentAt: null,
      expiresAt: null,
      ...NO_COMPLETION,
      recipients: [{ id: "r1", name, type: "SIGNER", status: "QUEUED", email: null, documentIds: ["d1"] }],
      documents: [{ id: "d1", fileName: "Agreement.pdf", visibility: "EVERYONE" }],
      artifacts: [],
    };
    return renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "e1" }), searchParams: Promise.resolve({}) }));
  };

  it("warns about a name that cannot be printed and keeps Send enabled", async () => {
    const html = await renderDraft("김민준");
    expect(html).toContain("Check before sending");
    expect(html).toContain("김민준");
    expect(html).toContain("Send for signing");
    expect(html).not.toContain("disabled");
  });

  it("shows no warning for a supported name", async () => {
    expect(await renderDraft("محمد علي")).not.toContain("Check before sending");
  });
});

const draft = {
  ...NO_COMPLETION,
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

describe("envelope page links into the wizard", () => {
  const render = async () => renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "e1" }), searchParams: Promise.resolve({}) }));

  beforeEach(() => {
    world.transport = "smtp";
    world.name = "";
    world.canCreate = true;
    world.envelope = { ...draft };
  });

  it("Continue editing on a draft returns to the envelope page", async () => {
    const html = await render();
    const href = /<a [^>]*href="([^"]*)"[^>]*>(?:<[^>]*>)*\s*Continue editing/.exec(html)?.[1];
    expect(href).toMatch(/back=%2Fdocuments%2Fesigning%2Fe1$/);
  });

  it.each(["VOIDED", "DECLINED", "EXPIRED"])("offers a copy, not an empty new envelope, on a %s envelope", async (status) => {
    world.envelope = { ...draft, status };
    const html = await render();
    expect(html).toContain("copy as new draft of e1");
    expect(html).not.toContain("/documents/esigning/new");
  });

  it("offers no copy to someone who cannot create envelopes", async () => {
    world.canCreate = false;
    world.envelope = { ...draft, status: "EXPIRED" };
    expect(await render()).not.toContain("copy as new draft");
  });
});

describe("a completed envelope's page", () => {
  const render = async () => renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "e1" }), searchParams: Promise.resolve({}) }));
  const documents = [{ id: "d1", fileName: "Deed.pdf", visibility: "EVERYONE" }, { id: "d2", fileName: "Lease.pdf", visibility: "EVERYONE" }];
  const artifact = (id: string, kind: string, documentId: string | null) => ({ id, kind, documentId, version: 1, byteSize: 2048, createdAt: new Date("2026-12-12T02:00:00Z") });
  const completed = {
    ...SENT, status: "COMPLETED", recipients: [{ ...MEI, status: "SIGNED" }], documents, pdfGenerationStatus: "COMPLETED", currentArtifactVersion: 1,
    artifacts: [artifact("s1", "SIGNED_DOCUMENT", "d1"), artifact("s2", "SIGNED_DOCUMENT", "d2"), artifact("c", "CERTIFICATE", null)],
  };
  const button = (html: string, name: string) => new RegExp('<a [^>]*class="[^"]*btn[^"]*"[^>]*>(?:<[^>]*>)*\\s*' + name).test(html);

  beforeEach(() => {
    world.envelope = completed;
  });

  it("gives no header download for one of two signed files, and lists both", async () => {
    const html = await render();
    expect(button(html, "Signed: ")).toBe(false);
    expect(html).toContain('aria-label="Signed: Deed.pdf"');
    expect(html).toContain('aria-label="Signed: Lease.pdf"');
    expect(button(html, "Certificate of completion")).toBe(true);
  });

  it("names the file on the header button when there is only one", async () => {
    world.envelope = { ...completed, documents: [documents[0]], artifacts: [artifact("s1", "SIGNED_DOCUMENT", "d1")] };
    expect(button(await render(), "Signed: Deed.pdf")).toBe(true);
  });

  it("shows who gets what, and each copy's filing", async () => {
    world.filings = [{
      id: "f1", documentId: "d2", title: "Lease", status: "COMPLETED", destinationKind: "ORPHAN", relativePath: "Ad hoc signing/2026",
      closedByHand: false, folderName: null, filedAt: new Date("2026-12-12T02:00:00Z"), webUrl: "https://files.example/lease", lastError: null, canRetry: false, canClose: false,
    }];
    const html = await render();
    world.filings = [];
    expect(html).toContain("Who gets what");
    expect(html).toContain("Open in SharePoint");
    expect(html).toContain("Not filed in SharePoint");
  });

  it("promises no completion email when mail only goes to the local outbox, however the links are delivered", async () => {
    world.transport = "outbox";
    world.envelope = { ...completed, status: "SENT", deliveryMethod: "SHARE_LINK" };
    expect(await render()).toContain("Email is not set up here, so no completion email is sent.");
    world.transport = "smtp";
    expect(await render()).not.toContain("Email is not set up here");
  });

  it("says the files could not be made and offers no download from a failed run", async () => {
    world.envelope = { ...completed, pdfGenerationStatus: "FAILED", currentArtifactVersion: null };
    const html = await render();
    expect(html).toContain("Files could not be made");
    expect(html).not.toContain("/artifacts/");
  });
});
