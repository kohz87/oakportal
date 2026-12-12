"use client";

import { useState } from "react";
import { Button, useToast } from "@/components/ui";
import { ManualCopyField } from "@/app/(staff)/_shared/ManualCopyField";
import { copyText } from "@/lib/browser/copy-text";

// The certificate ID with a copy button. A browser that refuses to copy gets the ID in a selected box to copy by hand.
export function CertificateIdCopy({ certificateId }: { certificateId: string }) {
  const { toast } = useToast();
  const [manual, setManual] = useState(false);
  const copy = async () => {
    const copied = await copyText(certificateId);
    setManual(!copied);
    if (copied) toast("Certificate ID copied");
  };
  return (
    <div className="esg-cert">
      <span className="esg-cert-label">Certificate ID</span>
      <span className="esg-cert-id">{certificateId}</span>
      <Button type="button" size="sm" variant="ghost" icon="copy" aria-label="Copy certificate ID" onClick={copy}>
        Copy
      </Button>
      {manual ? <ManualCopyField text={certificateId} label="Certificate ID" /> : null}
    </div>
  );
}
