"use client";

import { Button } from "@/components/ui";
import { ManualCopyField } from "@/app/(staff)/_shared/ManualCopyField";
import { useSignerLinkCopy } from "../_lib/use-signer-link-copy";

// Copies one signer's link, naming the signer. The link is shown (selected) only when the browser refuses to copy.
export function CopyLinkButton({
  envelopeId,
  recipientId,
  name,
  label = "Copy link for " + name,
  size = "sm",
}: {
  envelopeId: string;
  recipientId: string;
  name: string;
  label?: string;
  size?: "sm" | "md";
}) {
  const { copy, pending, manual } = useSignerLinkCopy(envelopeId, recipientId, name);
  return (
    <span className={manual ? "stack esg-copy-manual" : "stack"}>
      <Button type="button" className="esg-copy-btn" size={size} icon={size === "sm" ? "copy" : undefined} onClick={copy} disabled={pending}>
        {label}
      </Button>
      {manual ? <ManualCopyField text={manual} label={"Signing link for " + name} /> : null}
    </span>
  );
}
