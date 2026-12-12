import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";

// The mockup's "Download certificate (PDF)". The certificate holds full signer details, so it is never served from the
// public certificate ID alone: the completion email (which attaches it, or links it when the files are too large) is the way to get it. The card's "…" menu
// (children) sits beside it.
export function CertificateDownloadButton({ children }: { children?: ReactNode }) {
  return (
    <div className="auth-download">
      <div className="auth-download-row">
        <Button disabled icon="docs">
          Download certificate (PDF)
        </Button>
        {children}
      </div>
      <span className="foot-note">Find it in the completion email, or ask the person who sent the document.</span>
    </div>
  );
}
