import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import VerifyPage from "../page";
import { CertificateDownloadButton } from "./CertificateDownloadButton";
import { CertificateCheckUpload } from "./CertificateCheckUpload";
import { CheckResultNotice } from "./CheckResultNotice";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/server/esigning/public/resolve-certificate-by-id", () => ({ resolveCertificateById: async () => null }));
vi.mock("@/server/esigning/public/load-certificate-view", () => ({ loadCertificateView: vi.fn() }));
vi.mock("../_lib/allow-verify-view", () => ({ allowVerifyView: async () => false }));
vi.mock("@/lib/http/client-ip", () => ({ clientIp: () => undefined }));
vi.mock("@/lib/workspace/get-workspace-firm", () => ({ getWorkspaceFirm: vi.fn() }));
vi.mock("./CertificateLookupForm", () => ({ CertificateLookupForm: () => null }));

const page = async (id: string) => renderToStaticMarkup(await VerifyPage({ params: Promise.resolve({ id }), searchParams: Promise.resolve({}) }));

describe("the verification page wording", () => {
  it("says the certificate ID is near the top, found or not found and when rate limited", async () => {
    for (const id of ["unknown", "OAK-7F3K-29QD"]) {
      const html = await page(id);
      expect(html).toContain("printed near the top of the certificate");
      expect(html).not.toContain("bottom of the certificate");
    }
  });

  it("does not promise everyone a completion email", () => {
    expect(renderToStaticMarkup(<CertificateDownloadButton />)).toContain("or ask the person who sent the document.");
  });

  it("says exactly which PDF the file check accepts", () => {
    const html = renderToStaticMarkup(<CertificateCheckUpload certificateId="OAK-7F3K-29QD" />);
    expect(html).toContain("Check a signed PDF from this envelope");
    expect(html).toContain("signed PDF of one document, latest version, with or without the certificate at the end");
    expect(renderToStaticMarkup(<CheckResultNotice check="nomatch" />)).toContain("latest signed PDF of a document in this envelope, with or without its certificate");
  });

  it("uses a page-width card for the certificate check, found or rate limited", async () => {
    expect(await page("unknown")).toContain('class="auth-card wide"');
    expect(await page("OAK-7F3K-29QD")).toContain('class="auth-card wide"');
  });
});
