import { KeyValue } from "@/components/ui/KeyValue";
import { formatDateTime } from "@/lib/time/format";
import type { CertificateView } from "@/server/esigning/public/load-certificate-view";

// What the certificate states. Emails are masked; fingerprints are the SHA-256 of each signed copy.
export function CertificateSummary({ view }: { view: CertificateView }) {
  return (
    <KeyValue
      pairs={[
        ["Document", view.title + (view.companyName ? " - " + view.companyName : "")],
        ["Completed", view.completedAt ? formatDateTime(view.completedAt) : "Not completed yet"],
        ["Signed by", view.signers.map((s) => (
          <span key={s.name + s.maskedEmail}>
            {s.name} ({s.role}) {s.maskedEmail}{s.signedAt ? " · " + formatDateTime(s.signedAt).replaceAll(" ", "\xa0") : ""}
            <br />
          </span>
        ))],
        ["Fingerprint", view.documents.map((d) => (
          <span key={d.fileName} className="mono esg-fingerprint">
            {d.fileName}<br />SHA-256 <span className="esg-hash">{d.signedSha256 ?? "not issued"}</span>
          </span>
        ))],
      ]}
    />
  );
}
