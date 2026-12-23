import type { Metadata } from "next";
import { headers } from "next/headers";
import { NotFoundError } from "@/lib/errors";
import { clientIp } from "@/lib/http/client-ip";
import { AuthCard } from "@/components/auth/AuthCard";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { PublicFooter } from "@/components/public/PublicFooter";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { firstParam } from "@/lib/url/first-param";
import { isCertificateId } from "@/server/esigning/public/certificate-id";
import { isSignatureId } from "@/server/esigning/public/is-signature-id";
import { resolveCertificateById } from "@/server/esigning/public/resolve-certificate-by-id";
import { certificateCtx } from "@/server/esigning/public/public-ctx-for-certificate";
import { loadCertificateView } from "@/server/esigning/public/load-certificate-view";
import { allowVerifyView } from "./_lib/allow-verify-view";
import { CertificateLookupForm } from "./_components/CertificateLookupForm";
import { CertificateSummary } from "./_components/CertificateSummary";
import { CertificateDownloadButton } from "./_components/CertificateDownloadButton";
import { CertificateCheckMenu } from "./_components/CertificateCheckMenu";
import { CertificateCheckUpload } from "./_components/CertificateCheckUpload";
import { CheckResultNotice } from "./_components/CheckResultNotice";

const SUBTITLE = "Enter the certificate ID printed near the top of the certificate, or the ID under a signature";

export const metadata: Metadata = { title: "Check a signing certificate · Oakportal" };

// Public certificate check. Shows the certificate for its ID or for the ID of one of its signatures, and can check an uploaded PDF against its signed copies.
export default async function VerifyPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ check?: string | string[] }>;
}) {
  const { id: rawId } = await props.params;
  const search = await props.searchParams;
  const id = decodeURIComponent(rawId).toUpperCase();
  const check = firstParam(search.check) ?? null;
  const known = isCertificateId(id) || isSignatureId(id);
  if (known && !(await allowVerifyView(clientIp(await headers()), id))) {
    return (
      <>
        <AuthCard wide title="Check a signing certificate" subtitle={SUBTITLE}>
          <AuthNotice tone="bad" title="Too many requests" text="Try again later." />
        </AuthCard>
        <PublicFooter />
      </>
    );
  }
  const link = known ? await resolveCertificateById(id) : null;
  const view = link
    ? await loadCertificateView(certificateCtx(link.workspaceId, link.envelopeId)).catch((err: unknown) => {
        if (err instanceof NotFoundError) return null;
        throw err;
      })
    : null;
  // Only a certificate that was found names a firm.
  const firm = link && view ? await getWorkspaceFirm(link.workspaceId) : null;
  return (
    <>
      <AuthCard wide title="Check a signing certificate" subtitle={SUBTITLE}>
        <CertificateLookupForm defaultId={id === "UNKNOWN" ? "" : id} />
        {view ? (
          <>
            <AuthNotice tone="ok" title={isSignatureId(id) ? "This signature is genuine" : "This certificate is genuine"} text={firm?.name.trim() ? "Issued by " + firm.name.trim() + " through Oakportal" : "Issued through Oakportal"} />
            <CertificateSummary view={view} />
            <CertificateDownloadButton>
              <CertificateCheckMenu>
                <CertificateCheckUpload certificateId={view.certificateId} />
              </CertificateCheckMenu>
            </CertificateDownloadButton>
            <CheckResultNotice check={check} />
          </>
        ) : (
          <AuthNotice tone="bad" title="No certificate found" text="Check the ID on the certificate or under the signature and try again." />
        )}
      </AuthCard>
      <PublicFooter firmName={firm?.name} />
    </>
  );
}
