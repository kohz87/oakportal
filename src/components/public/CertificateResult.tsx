import { AuthNotice } from "@/components/auth/AuthNotice";
import { KeyValue } from "@/components/ui/KeyValue";
import type { SampleCertificate } from "@/lib/verify/sample-certificate";

export function CertificateResult({ certificate }: { certificate: SampleCertificate | null }) {
  if (!certificate) {
    return <AuthNotice tone="bad" title="No certificate found" text="Check the ID on the certificate and try again." />;
  }
  return (
    <>
      <AuthNotice tone="ok" title="This certificate is genuine" text="Issued by Oaktree Solutions through Oakportal" />
      <KeyValue
        pairs={[
          ["Document", certificate.document],
          ["Completed", certificate.completed],
          ["Signed by", certificate.signers.map((line) => <span key={line}>{line}<br /></span>)],
          ["Fingerprint", <span key="fp" className="mono">{certificate.fingerprint}</span>],
        ]}
      />
      <p className="auth-foot">Sample result from the prototype. Real lookups come with e-signing.</p>
    </>
  );
}
