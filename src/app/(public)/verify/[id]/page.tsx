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

export const metadata: Metadata = { title: "Check a signing certificate · Oakportal" };

// Public certificate check. Shows the certificate for an ID, and can check an uploaded PDF against its signed copies.
export default async function VerifyPage(props: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ check?: string | string[] }>;
}) {
  const { id: rawId } = await props.params;
  const search = await props.searchParams;
  const id = decodeURIComponent(rawId).toUpperCase();
  const check = firstParam(search.check) ?? null;
  if (isCertificateId(id) && !(await allowVerifyView(clientIp(await headers()), id))) {
    return (
      <>
        <AuthCard wide title="Check a signing certificate" subtitle="Enter the certificate ID printed near the top of the certificate">
          <AuthNotice tone="bad" title="Too many requests" text="Try again later." />
        </AuthCard>
        <PublicFooter />
      </>
    );
  }
  const link = isCertificateId(id) ? await resolveCertificateById(id) : null;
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
      <AuthCard wide title="Check a signing certificate" subtitle="Enter the certificate ID printed near the top of the certificate">
        <CertificateLookupForm defaultId={id === "UNKNOWN" ? "" : id} />
        {view ? (
          <>
            <AuthNotice tone="ok" title="This certificate is genuine" text={firm?.name.trim() ? "Issued by " + firm.name.trim() + " through Oakportal" : "Issued through Oakportal"} />
            <CertificateSummary view={view} />
            <CertificateDownloadButton>
              <CertificateCheckMenu>
                <CertificateCheckUpload certificateId={id} />
              </CertificateCheckMenu>
            </CertificateDownloadButton>
            <CheckResultNotice check={check} />
          </>
        ) : (
          <AuthNotice tone="bad" title="No certificate found" text="Check the ID on the certificate and try again." />
        )}
      </AuthCard>
      <PublicFooter firmName={firm?.name} />
    </>
  );
}
