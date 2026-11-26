import { CertificateResult } from "@/components/public/CertificateResult";
import { findSampleCertificate } from "@/lib/verify/sample-certificate";
import { VerifyForm } from "./VerifyForm";

export default async function VerifyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <VerifyForm defaultId={id}>
      <CertificateResult certificate={findSampleCertificate(id)} />
    </VerifyForm>
  );
}
