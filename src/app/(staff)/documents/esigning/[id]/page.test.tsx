import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

const world = vi.hoisted(() => ({ envelope: {} as Record<string, unknown>, transport: "smtp", canCreate: true, emails: new Map<string, string>(), emailIds: [] as string[] }));

vi.mock("@/server/esigning/load-self-sign", () => ({ loadSelfSign: vi.fn(async () => null) }));
vi.mock("@/lib/db/client", () => ({ db: {} }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
  redirect: (href: string) => {
    throw new Error("redirect " + href);
  },
  useRouter: () => ({}),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({ workspaceId: "w1" }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: async () => world.canCreate }));
vi.mock("@/lib/workspace/load-user-emails", () => ({
  loadUserEmails: async (_ctx: unknown, ids: string[]) => {
    world.emailIds = ids;
    return world.emails;
  },
}));
vi.mock("@/lib/workspace/load-user-names", () => ({ loadUserNames: async () => new Map() }));
vi.mock("@/server/esigning/get-envelope-closure", () => ({
  getEnvelopeClosure: async () => {
    const status = world.envelope.status as string;
    return ["VOIDED", "DECLINED", "EXPIRED"].includes(status) ? { kind: status, at: null, actor: null, reason: null } : null;
  },
}));
vi.mock("@/lib/mail/resolve-mail-transport", () => ({ resolveMailTransport: async () => ({ kind: world.transport }) }));
vi.mock("@/server/sharepoint/filing/list-envelope-filings", () => ({ listEnvelopeFilings: async () => [] }));
vi.mock("@/server/sharepoint/load-sharepoint-connector", () => ({ loadSharePointConnector: async () => null }));
vi.mock("@/server/esigning/get-envelope", () => ({ getEnvelope: async () => world.envelope }));
vi.mock("@/server/esigning/load-next-reminder", () => ({ loadNextReminder: async () => null }));
vi.mock("@/components/score/HandToScoreSlot", () => ({ HandToScoreSlot: () => null }));
vi.mock("@/components/score/ScoreWorkingSlot", () => ({ ScoreWorkingSlot: () => null }));
vi.mock("./_components/CopyAsDraftButton", () => ({
  CopyAsDraftButton: ({ envelopeId, variant }: { envelopeId: string; variant: string }) => <i>{variant} copy as new draft of {envelopeId}</i>,
}));
vi.mock("./_components/CertificateIdCopy", () => ({ CertificateIdCopy: ({ certificateId }: { certificateId: string }) => <i>{certificateId}</i> }));
vi.mock("./_components/AuditTrailCard", () => ({
  AuditTrailCard: ({ staffEmails }: { staffEmails: ReadonlyMap<string, string> }) => <i>{"audit card emails " + [...staffEmails].map(([id, email]) => id + "=" + email).join()}</i>,
}));
vi.mock("./_components/DeliveryRulesCard", () => ({ DeliveryRulesCard: () => <i>delivery card</i> }));
vi.mock("./_components/DocumentsCard", () => ({
  DocumentsCard: ({ back, downloadFailure }: { back?: string; downloadFailure?: string | null }) => (
    <i>{"documents card" + (back ? " back " + back : "") + (downloadFailure ? " said " + downloadFailure : "")}</i>
  ),
}));
vi.mock("./_components/DistributionCard", () => ({ DistributionCard: () => <i>distribution card</i> }));
vi.mock("./_components/ScheduleCard", () => ({ ScheduleCard: () => <i>schedule card</i> }));
vi.mock("./_components/SignersCard", () => ({ SignersCard: ({ sendsBy }: { sendsBy: string }) => <i>signers by {sendsBy}</i> }));
vi.mock("./_components/SendReminderButton", () => ({ SendReminderButton: () => <i>reminder button</i> }));
vi.mock("./_components/VoidEnvelopeForm", () => ({ VoidEnvelopeForm: () => null }));
vi.mock("./_components/EnvelopeMoreMenu", () => ({ EnvelopeMoreMenu: ({ previewHref }: { previewHref: string | null }) => <i data-preview={previewHref ?? "none"} /> }));
vi.mock("./_components/EmailFailedNotice", () => ({
  EmailFailedNotice: ({ names, maybeSentNames, notEmailedNames, unrecordedNames, canSendAgain }: { names: string[]; maybeSentNames: string[]; notEmailedNames: string[]; unrecordedNames: string[]; canSendAgain: boolean }) => (
    <i>{"failed: " + names.join() + "; maybe: " + maybeSentNames.join() + "; not emailed: " + notEmailedNames.join() + (unrecordedNames.length ? "; no record: " + unrecordedNames.join() + (canSendAgain ? ", send again" : ", copy") : "")}</i>
  ),
}));

const MEI = { id: "a", name: "Mei Ling Tan", type: "SIGNER", status: "NOTIFIED", linkAvailable: true };
const AHMAD = { id: "b", name: "Ahmad Faiz", type: "SIGNER", status: "QUEUED", linkAvailable: false };
const SENT = {
  id: "e1", status: "SENT", deliveryMethod: "EMAIL", signingOrder: "PARALLEL", displayTitle: "Share transfer", companyName: "Kopi Pte. Ltd.",
  certificateId: "CERT-000-SAMPLE", sentAt: null, completedAt: null, expiresAt: null, recipients: [MEI, AHMAD], events: [] as object[],
  documents: [], artifacts: [], completionCopyEmails: [],
};
const render = async (query: Record<string, string> = {}) =>
  renderToStaticMarkup(await Page({ params: Promise.resolve({ id: "e1" }), searchParams: Promise.resolve(query) }));

beforeEach(() => {
  world.envelope = SENT;
  world.transport = "smtp";
  world.canCreate = true;
  world.emails = new Map();
  world.emailIds = [];
});

describe("a signer no email is recorded for", () => {
  const due = (ageMs: number) => ({ ...SENT, events: [{ action: "SENT", recipientId: "a", mail: null, mailDue: true, createdAt: new Date(Date.now() - ageMs) }] });

  it("is named with Send again, or with the link where nothing can be emailed", async () => {
    world.envelope = due(120_000);
    expect(await render()).toContain("no record: Mei Ling Tan, send again");
    world.transport = "outbox";
    expect(await render()).toContain("no record: Mei Ling Tan, copy");
  });

  it("is not named while the email may be on its way, nor once they opened the link", async () => {
    world.envelope = due(5_000);
    expect(await render()).not.toContain("no record");
    world.envelope = { ...due(120_000), recipients: [{ ...MEI, viewedAt: new Date() }, AHMAD] };
    expect(await render()).not.toContain("no record");
  });
});

// Regression (GJ, M1): the page said nothing, and the signer waited for a code that never came.
it("says of an envelope sent with a one-time code that the signer can't get it, only where email is not set up", async () => {
  world.envelope = { ...SENT, recipients: [{ ...MEI, requiresAccessCode: true }, AHMAD] };
  expect(await render()).not.toContain("one-time code");
  world.transport = "outbox";
  expect(await render()).toContain("Mei Ling Tan can’t open this envelope: it asks for a one-time code by email, and email is not set up here.");
});

describe("the Back button", () => {
  const backLink = (html: string) => /<a [^>]*href="([^"]*)"[^>]*>(?:<[^>]*>)*\s*Back</.exec(html)?.[1]?.replaceAll("&amp;", "&");

  it("returns to the list as it was left, or to the company page, and falls back to the list", async () => {
    expect(backLink(await render({ back: "/documents/esigning?tab=void&page=2" }))).toBe("/documents/esigning?tab=void&page=2#row-e1");
    expect(backLink(await render({ back: "/companies/c1?tab=signing" }))).toBe("/companies/c1?tab=signing");
    expect(backLink(await render({ back: "https://evil.example" }))).toBe("/documents/esigning#row-e1");
    expect(backLink(await render())).toBe("/documents/esigning");
  });
});

describe("a draft", () => {
  beforeEach(() => {
    world.envelope = { ...SENT, status: "DRAFT" };
  });

  it("opens straight in the wizard", async () => {
    await expect(render()).rejects.toThrow(/^redirect \/documents\/esigning\/new\?envelope=e1$/);
    await expect(render({ back: "/companies/c1" })).rejects.toThrow("redirect /documents/esigning/new?envelope=e1&back=%2Fcompanies%2Fc1");
  });

  it("never tells the wizard to return to this page, so Cancel cannot loop", async () => {
    await expect(render({ back: "/documents/esigning/e1" })).rejects.toThrow("back=%2Fdocuments%2Fesigning%23row-e1");
  });
});

describe("a sent envelope's page", () => {
  it("leads with the summary: company, progress, status and certificate ID", async () => {
    const html = await render();
    expect(html).toContain("Kopi Pte. Ltd.");
    expect(html).toContain("0/2 signed");
    expect(html).toContain("In progress");
    expect(html).toContain("CERT-000-SAMPLE");
    expect(html.indexOf("0/2 signed")).toBeLessThan(html.indexOf("signers by"));
  });

  it("has the schedule card, and no distribution, filing, preview or signing links card", async () => {
    const html = await render();
    expect(html).toContain("schedule card");
    for (const gone of ["distribution card", "Who gets what", "Signing links", "What the signer sees", "SharePoint"]) expect(html).not.toContain(gone);
  });

  it("previews as the signer from the menu, coming back here with the return address kept", async () => {
    const html = await render({ back: "/companies/c1" });
    expect(html).toContain('data-preview="/preview/envelope/e1?back=%2Fdocuments%2Fesigning%2Fe1%3Fback%3D%252Fcompanies%252Fc1"');
  });

  it("has the reminder button only where a reminder would be emailed", async () => {
    expect(await render()).toContain("reminder button");
    world.envelope = { ...SENT, deliveryMethod: "SHARE_LINK" };
    expect(await render()).not.toContain("reminder button");
    world.envelope = SENT;
    world.transport = "outbox";
    const html = await render();
    expect(html).not.toContain("reminder button");
    expect(html).toContain("signers by SHARE_LINK");
  });
});

describe("the CC people", () => {
  const priya = { id: "c1", name: "Priya Raman", type: "CC", status: "QUEUED", email: "priya@kopi.example" };

  it("have their own card right after the signers, only when there are some", async () => {
    expect(await render()).not.toContain("Copies (CC)");
    world.envelope = { ...SENT, recipients: [MEI, AHMAD, priya] };
    const html = await render();
    expect(html.indexOf("signers by")).toBeLessThan(html.indexOf("Copies (CC)"));
    expect(html.replace(/<wbr\/>|<\/?span[^>]*>/g, "")).toContain("priya@kopi.example");
    expect(html).not.toContain("Not sent the completed documents");
  });

  it("are said to get no completed documents only when copies are off", async () => {
    world.envelope = { ...SENT, recipients: [MEI, priya], copyCcOnCompletion: false };
    expect(await render()).toContain("Not sent the completed documents");
  });
});

describe("the audit trail card", () => {
  it("is given the staff emails loaded for the people who acted, so a team member can be matched to their signer row", async () => {
    world.envelope = { ...SENT, events: [{ action: "SENT", actorUserId: "u1" }, { action: "LINK_RESENT", actorUserId: "u1" }, { action: "VIEWED", actorUserId: null }] };
    world.emails = new Map([["u1", "koh@example.test"]]);
    expect(await render()).toContain("audit card emails u1=koh@example.test");
    expect(new Set(world.emailIds)).toEqual(new Set(["u1"]));
  });
});

describe("mail problems", () => {
  const failed = { action: "EMAIL_FAILED", recipientId: "a", mail: "invite" };

  it("are read from the recorded trail, so they survive a reload", async () => {
    world.envelope = { ...SENT, events: [failed] };
    expect(await render()).toContain("failed: Mei Ling Tan;");
  });

  it("are cleared by a later send, and not taken from the address bar", async () => {
    world.envelope = { ...SENT, events: [failed, { action: "LINK_RESENT", recipientId: "a", mail: "resend" }] };
    expect(await render({ emailFailed: "a" })).toContain("failed: ;");
  });

  it("are not raised once the signer has opened the link", async () => {
    const consented = { action: "CONSENTED", recipientId: "a" };
    const opened = { ...MEI, viewedAt: new Date("2026-12-02T03:00:00Z") };
    world.envelope = { ...SENT, recipients: [opened, AHMAD], events: [failed, consented] };
    expect(await render()).toContain("failed: ;");
    world.envelope = { ...world.envelope, events: [{ ...failed, notEmailed: true }, consented] };
    expect(await render()).toContain("not emailed: </i>");
  });

  it("name a send that may have gone out, and an invitation that never left", async () => {
    world.envelope = { ...SENT, events: [{ action: "MANUAL_REMINDER_SENT", recipientId: "a", mail: "reminder", maybeSent: true }] };
    expect(await render()).toContain("maybe: Mei Ling Tan;");
    world.envelope = { ...SENT, events: [{ ...failed, notEmailed: true }] };
    expect(await render()).toContain("not emailed: Mei Ling Tan");
  });
});

describe("a failed Download all", () => {
  it("is said by the documents card, with the reason, and the return address is kept", async () => {
    expect(await render()).not.toContain(" said ");
    expect(await render({ download: "failed" })).toContain("said The zip could not be made.");
    expect(await render({ download: "denied", back: "/companies/c1" })).toContain("back /companies/c1 said You do not have access to these files.");
    expect(await render({ download: "constructor" })).not.toContain(" said ");
  });
});

describe("closed and completed envelopes", () => {
  it.each(["VOIDED", "DECLINED", "EXPIRED"])("offers a copy on a %s envelope, with no schedule card", async (status) => {
    world.envelope = { ...SENT, status };
    const html = await render();
    expect(html).toContain("primary copy as new draft of e1");
    expect(html).not.toContain("schedule card");
    expect(html).not.toContain("distribution card");
  });

  it("offers a copy and shows the distribution card on a completed envelope", async () => {
    world.envelope = { ...SENT, status: "COMPLETED" };
    const html = await render();
    expect(html).toContain("default copy as new draft of e1");
    expect(html).toContain("distribution card");
    expect(html).not.toContain("schedule card");
  });

  it("offers no copy to someone who cannot create envelopes", async () => {
    world.canCreate = false;
    world.envelope = { ...SENT, status: "EXPIRED" };
    expect(await render()).not.toContain("copy as new draft");
  });
});
