import { KeyValue } from "@/components/ui/KeyValue";
import { formatDateTime } from "@/lib/time/format";
import type { CertificateView } from "@/server/esigning/public/load-certificate-view";
import { CertificateFingerprints } from "./CertificateFingerprints";

// What the certificate states. Emails are masked; the fingerprints of the signed copies are listed below, each with a copy button.
export function CertificateSummary({ view }: { view: CertificateView }) {
  return (
    <>
      <KeyValue
        pairs={[
          ["Document", view.title + (view.companyName ? " - " + view.companyName : "")],
          ["Completed", view.completedAt ? formatDateTime(view.completedAt) : "Not completed yet"],
          ["Signed by", view.signers.map((s) => (
            <span key={s.name + s.maskedEmail}>
              {s.name} ({s.role}) {s.maskedEmail}{s.signedAt ? " · " + formatDateTime(s.signedAt).replaceAll(" ", "\xa0") : ""}
              {s.signatureId ? <><br />Signature ID: <span className="mono">{s.signatureId}</span></> : null}
              <br />
            </span>
          ))],
        ]}
      />
      <CertificateFingerprints documents={view.documents} />
    </>
  );
}
