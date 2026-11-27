"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { ManualCopyField } from "@/app/(staff)/_shared/ManualCopyField";
import { useCopyText } from "@/app/(staff)/_shared/use-copy-text";
import { getRecipientLinkAction } from "../actions/get-recipient-link-action";

// Fetches one signer's link and copies it. The link is shown only when the browser refuses to copy (then it is selected for Ctrl C).
export function CopyLinkButton({
  envelopeId,
  recipientId,
  label = "Copy",
  size = "sm",
}: {
  envelopeId: string;
  recipientId: string;
  label?: string;
  size?: "sm" | "md";
}) {
  const [message, setMessage] = useState<string | null>(null);
  const [manual, setManual] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const copyText = useCopyText();
  const copy = () => {
    startTransition(async () => {
      setManual(null);
      const result = await getRecipientLinkAction(envelopeId, recipientId);
      if (!result.ok) {
        setMessage(result.error);
        return;
      }
      const ok = await copyText(result.url, "Signer link copied");
      setMessage(ok ? "Copied" : null);
      setManual(ok ? null : result.url);
    });
  };
  return (
    <span className="stack">
      <Button type="button" size={size} icon={size === "sm" ? "copy" : undefined} onClick={copy} disabled={pending}>
        {label}
      </Button>
      {message ? <span className="foot-note">{message}</span> : null}
      {manual ? <ManualCopyField text={manual} label="Signer link" /> : null}
    </span>
  );
}
