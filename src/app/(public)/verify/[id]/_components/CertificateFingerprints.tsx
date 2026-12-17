import type { CertificateView } from "@/server/esigning/public/load-certificate-view";
import { CopyHashButton } from "./CopyHashButton";

// The SHA-256 of each signed copy: the file name, then its fingerprint on one line with a copy button. Only a completed copy has one.
export function CertificateFingerprints({ documents }: { documents: CertificateView["documents"] }) {
  return (
    <section className="cert-files" aria-label="Fingerprints">
      <h2>Fingerprints</h2>
      <p className="foot-note">SHA-256 of each signed copy.</p>
      <ul>
        {documents.map((d, index) => (
          // Two documents may share a file name.
          <li key={index + ":" + d.fileName}>
            <b className="cert-name" title={d.fileName}>{d.fileName}</b>
            {d.signedSha256 ? (
              <span className="cert-hash-row">
                <code className="mono cert-hash">{d.signedSha256}</code>
                <CopyHashButton value={d.signedSha256} name={d.fileName} />
              </span>
            ) : (
              <span className="foot-note">Not issued</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
