"use client";

import { useState, useTransition } from "react";
import { Button, useToast } from "@/components/ui";
import { ManualCopyField } from "@/app/(staff)/_shared/ManualCopyField";
import { copyText } from "@/lib/browser/copy-text";
import { copySignerLink } from "../_lib/copy-signer-link";
import { getRecipientLinkAction } from "../actions/get-recipient-link-action";

// Fetches one signer's link and copies it, naming the signer. The link is shown (selected) only when the browser refuses to copy.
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
  const [message, setMessage] = useState<string | null>(null);
  const [manual, setManual] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();
  const copy = () => {
    startTransition(async () => {
      setManual(null);
      const outcome = await copySignerLink({ name, fetchLink: () => getRecipientLinkAction(envelopeId, recipientId), copy: copyText });
      if (outcome.toast) toast(outcome.toast);
      setMessage(outcome.error);
      setManual(outcome.manualUrl);
    });
  };
  return (
    <span className={manual ? "stack esg-copy-manual" : "stack"}>
      <Button type="button" className="esg-copy-btn" size={size} icon={size === "sm" ? "copy" : undefined} onClick={copy} disabled={pending}>
        {label}
      </Button>
      {message ? <span className="foot-note">{message}</span> : null}
      {manual ? <ManualCopyField text={manual} label={"Signing link for " + name} /> : null}
    </span>
  );
}
