import { Button } from "@/components/ui/Button";

// The mockup's "Download certificate (PDF)". The certificate holds full signer details, so it is never served from the
// public certificate ID alone: the signed link in the completion email is the way to download it.
export function CertificateDownloadButton() {
  return (
    <div className="auth-download">
      <Button disabled icon="docs">
        Download certificate (PDF)
      </Button>
      <span className="foot-note">Use the download link in the completion email.</span>
    </div>
  );
}
