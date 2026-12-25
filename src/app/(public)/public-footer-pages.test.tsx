import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PublicLayout from "./layout";
import PublicNotFound from "./not-found";
import FormPage from "./f/[publicId]/page";
import RequestPage from "./r/[token]/page";
import SignPage from "./s/[token]/page";
import VerifyPage from "./verify/[id]/page";
import LinkNotWorkingPage from "./verify/link-not-working/page";

const h = vi.hoisted(() => ({
  getWorkspaceFirm: vi.fn(async () => ({ name: "Oaktree Demo", address: null, uen: null })),
  form: { state: null as unknown },
  request: { link: null as unknown, view: null as unknown },
  sign: { link: null as unknown, nextSteps: vi.fn(async () => ({})) },
  verify: { link: null as unknown, view: null as unknown, allowed: true },
}));

vi.mock("@/lib/workspace/get-workspace-firm", () => ({ getWorkspaceFirm: h.getWorkspaceFirm }));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("not found");
  },
}));

// Client form
vi.mock("@/server/forms/public/resolve-form-by-public-id", () => ({ resolveFormByPublicId: async () => ({ workspaceId: "w1", formId: "f1" }) }));
vi.mock("./f/[publicId]/_lib/load-form-page-state", () => ({ loadFormPageState: async () => h.form.state }));
vi.mock("./f/[publicId]/_components/PublicFormView", () => ({ PublicFormView: () => null }));
vi.mock("./f/[publicId]/_components/PublicFormStateCard", () => ({ PublicFormStateCard: () => null }));
vi.mock("./f/[publicId]/_components/PublicFormThanks", () => ({ PublicFormThanks: () => null }));

// Document request
vi.mock("@/server/requests/public/resolve-request-by-token", () => ({ resolveRequestByToken: async () => h.request.link }));
vi.mock("@/server/requests/public/load-public-request", () => ({ loadPublicRequest: async () => h.request.view }));
vi.mock("./r/[token]/_components/PublicRequestView", () => ({ PublicRequestView: () => null }));
vi.mock("./r/[token]/_components/PublicStateCard", () => ({ PublicStateCard: () => null }));
vi.mock("./r/[token]/_components/PublicThanksCard", () => ({ PublicThanksCard: () => null }));

// Signing
vi.mock("./s/[token]/_lib/load-link-context", () => ({ loadLinkContext: async () => h.sign.link }));
vi.mock("./s/[token]/_components/SigningPageView", () => ({ SigningPageView: () => null }));
vi.mock("./s/[token]/_lib/load-staff-signing", () => ({ loadStaffSigning: async () => ({ saved: {}, auto: null }) }));
vi.mock("@/server/esigning/public/load-signer-next-steps", () => ({ loadSignerNextSteps: h.sign.nextSteps }));
vi.mock("@/server/esigning/public/load-signer-sender-name", () => ({ loadSignerSenderName: async () => null }));
vi.mock("@/server/esigning/public/load-other-signatures", () => ({ loadOtherSignatures: async () => [] }));
vi.mock("@/server/esigning/public/others-still-filling", () => ({ othersStillFilling: async () => false }));
vi.mock("@/server/esigning/public/load-draft-answers", () => ({ loadDraftAnswers: async () => null }));
vi.mock("@/server/esigning/public/load-signer-finish", () => ({ loadSignerFinish: async () => null }));
vi.mock("@/components/public/NotActiveCard", () => ({ NotActiveCard: () => null }));

// Certificate check
vi.mock("@/server/esigning/public/resolve-certificate-by-id", () => ({ resolveCertificateById: async () => h.verify.link }));
vi.mock("@/server/esigning/public/certificate-id", () => ({ isCertificateId: () => true }));
vi.mock("@/server/esigning/public/public-ctx-for-certificate", () => ({ certificateCtx: () => ({}) }));
vi.mock("@/server/esigning/public/load-certificate-view", () => ({ loadCertificateView: async () => h.verify.view }));
vi.mock("./verify/[id]/_lib/allow-verify-view", () => ({ allowVerifyView: async () => h.verify.allowed }));
vi.mock("@/lib/http/client-ip", () => ({ clientIp: () => undefined }));
vi.mock("@/components/auth/AuthCard", () => ({ AuthCard: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("@/components/auth/AuthNotice", () => ({ AuthNotice: ({ text }: { text: string }) => <i>{text}</i> }));
vi.mock("./verify/[id]/_components/CertificateLookupForm", () => ({ CertificateLookupForm: () => null }));
vi.mock("./verify/[id]/_components/CertificateSummary", () => ({ CertificateSummary: () => null }));
vi.mock("./verify/[id]/_components/CertificateDownloadButton", () => ({ CertificateDownloadButton: () => null }));
vi.mock("./verify/[id]/_components/CertificateCheckMenu", () => ({ CertificateCheckMenu: () => null }));
vi.mock("./verify/[id]/_components/CertificateCheckUpload", () => ({ CertificateCheckUpload: () => null }));
vi.mock("./verify/[id]/_components/CheckResultNotice", () => ({ CheckResultNotice: () => null }));

const FIRM_FOOTER = '<p class="auth-foot">Oakportal · Oaktree Demo</p>';
const BARE_FOOTER = '<p class="auth-foot">Oakportal</p>';
const PARAMS = { params: Promise.resolve({ token: "t1", id: "c1", publicId: "p1" }), searchParams: Promise.resolve({}) };

// The one footer on the page. The cards are stubbed out; the certificate page's notice keeps its text.
function footerOf(html: string) {
  return html.match(/<p class="auth-foot">[^<]*<\/p>/)?.[0] ?? "";
}

beforeEach(() => {
  h.getWorkspaceFirm.mockClear();
  h.form.state = null;
  h.request.link = null;
  h.request.view = null;
  h.sign.link = null;
  h.verify.link = null;
  h.verify.view = null;
  h.verify.allowed = true;
});

describe("the public layout", () => {
  it("frames the page without a footer of its own", () => {
    const html = renderToStaticMarkup(<PublicLayout><b>x</b></PublicLayout>);
    expect(html).not.toContain("Oaktree");
    expect(html).not.toContain("auth-foot");
  });
});

describe("the dead-link page", () => {
  it("shows only the product name, since no workspace is known", () => {
    expect(footerOf(renderToStaticMarkup(<PublicNotFound />))).toBe(BARE_FOOTER);
  });
});

const FRAME = { logo: "product", showFooter: true, firmName: "Oaktree Demo" };

describe("the form page footer", () => {
  it.each([
    { kind: "form", form: {} },
    { kind: "closed", title: "Closed", frame: FRAME },
    { kind: "thanks", title: "Thanks", frame: FRAME },
  ])("names the firm on a $kind form", async (state) => {
    h.form.state = state;
    const html = renderToStaticMarkup(await FormPage(PARAMS));
    expect(footerOf(html)).toBe(FIRM_FOOTER);
    if (state.kind === "form") expect(h.getWorkspaceFirm).toHaveBeenCalledWith("w1");
  });

  it.each(["closed", "thanks"])("shows no footer on a %s page of a form that hides it", async (kind) => {
    h.form.state = { kind, title: "T", frame: { logo: "none", showFooter: false, firmName: "Kopi Lane" } };
    expect(footerOf(renderToStaticMarkup(await FormPage(PARAMS)))).toBe("");
  });

  it.each(["closed", "thanks"])("names the form's firm in the footer of a %s page", async (kind) => {
    h.form.state = { kind, title: "T", frame: { logo: "firm", showFooter: true, firmName: "Kopi Lane" } };
    expect(footerOf(renderToStaticMarkup(await FormPage(PARAMS)))).toBe('<p class="auth-foot">Oakportal · Kopi Lane</p>');
  });

  it("names no firm on a link that does not work", async () => {
    h.form.state = { kind: "link-invalid", title: "Intake form" };
    const html = renderToStaticMarkup(await FormPage(PARAMS));
    expect(html).not.toContain("Oaktree Demo");
    expect(footerOf(html)).toBe(BARE_FOOTER);
  });
});

describe("the document request page footer", () => {
  it("names no firm for a link that does not resolve or is inactive", async () => {
    expect(footerOf(renderToStaticMarkup(await RequestPage(PARAMS)))).toBe(BARE_FOOTER);
    h.request.link = { workspaceId: "w1", requestId: "r1" };
    h.request.view = { state: "inactive" };
    expect(footerOf(renderToStaticMarkup(await RequestPage(PARAMS)))).toBe(BARE_FOOTER);
  });

  it.each(["expired", "cancelled", "done", "open"])("names the firm on a %s request", async (state) => {
    h.request.link = { workspaceId: "w1", requestId: "r1" };
    h.request.view = { state, companyName: "Kopi Lane" };
    expect(footerOf(renderToStaticMarkup(await RequestPage(PARAMS)))).toBe(FIRM_FOOTER);
  });
});

describe("the signing page footer", () => {
  it("names no firm for a dead signing link", async () => {
    expect(footerOf(renderToStaticMarkup(await SignPage(PARAMS)))).toBe(BARE_FOOTER);
  });

  it("names the firm on a live signing link", async () => {
    h.sign.link = { ctx: { workspaceId: "w1" }, session: { state: "sign" } };
    expect(footerOf(renderToStaticMarkup(await SignPage(PARAMS)))).toBe(FIRM_FOOTER);
  });

  it("reads what happens next only for a finished page", async () => {
    for (const state of ["consent", "code", "sign"]) {
      h.sign.link = { ctx: { workspaceId: "w1" }, session: { state } };
      await SignPage(PARAMS);
    }
    expect(h.sign.nextSteps).not.toHaveBeenCalled();
    h.sign.link = { ctx: { workspaceId: "w1" }, session: { state: "expired" } };
    await SignPage(PARAMS);
    expect(h.sign.nextSteps).toHaveBeenCalledTimes(1);
  });
});

describe("the download link page footer", () => {
  it("names no firm, since nothing about the document is known", () => {
    expect(footerOf(renderToStaticMarkup(<LinkNotWorkingPage />))).toBe(BARE_FOOTER);
  });
});

describe("the certificate check page footer", () => {
  it("names the firm that issued a certificate that is found", async () => {
    h.verify.link = { workspaceId: "w1", envelopeId: "e1" };
    h.verify.view = {};
    expect(footerOf(renderToStaticMarkup(await VerifyPage(PARAMS)))).toBe(FIRM_FOOTER);
  });

  it("says the certificate was issued by that same firm", async () => {
    h.verify.link = { workspaceId: "w1", envelopeId: "e1" };
    h.verify.view = {};
    const html = renderToStaticMarkup(await VerifyPage(PARAMS));
    expect(html).toContain("<i>Issued by Oaktree Demo through Oakportal</i>");
    expect(html).not.toContain("Oaktree Solutions");
  });

  it("names no issuer when the workspace has no name", async () => {
    h.getWorkspaceFirm.mockResolvedValueOnce({ name: "", address: null, uen: null });
    h.verify.link = { workspaceId: "w1", envelopeId: "e1" };
    h.verify.view = {};
    expect(renderToStaticMarkup(await VerifyPage(PARAMS))).toContain("<i>Issued through Oakportal</i>");
  });

  it("names no firm when no certificate matches", async () => {
    expect(footerOf(renderToStaticMarkup(await VerifyPage(PARAMS)))).toBe(BARE_FOOTER);
  });

  it("names no firm when the check is rate limited", async () => {
    h.verify.allowed = false;
    expect(footerOf(renderToStaticMarkup(await VerifyPage(PARAMS)))).toBe(BARE_FOOTER);
  });
});
