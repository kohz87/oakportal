"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { getRecipientLinkAction } from "../actions/get-recipient-link-action";

// Fetches one signer's link and copies it. The link itself is never shown on the page.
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
  const [pending, startTransition] = useTransition();
  const copy = () => {
    startTransition(async () => {
      const result = await getRecipientLinkAction(envelopeId, recipientId);
      if (!result.ok) {
        setMessage(result.error);
        return;
      }
      try {
        await navigator.clipboard.writeText(result.url);
        setMessage("Copied");
      } catch {
        setMessage("Copy is blocked here. Try again from a secure page.");
      }
    });
  };
  return (
    <span className="stack">
      <Button type="button" size={size} icon={size === "sm" ? "copy" : undefined} onClick={copy} disabled={pending}>
        {label}
      </Button>
      {message ? <span className="foot-note">{message}</span> : null}
    </span>
  );
}
