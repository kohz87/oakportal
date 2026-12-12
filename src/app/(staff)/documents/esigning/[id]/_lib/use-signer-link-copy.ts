"use client";

import { useState, useTransition } from "react";
import { useToast } from "@/components/ui";
import { copyText } from "@/lib/browser/copy-text";
import { getRecipientLinkAction } from "../actions/get-recipient-link-action";
import { copySignerLink } from "./copy-signer-link";

// Fetches one signer's link and copies it, saying what happened in a toast. manual is the link to show for copying by hand, set
// only when the browser refused to copy.
export function useSignerLinkCopy(envelopeId: string, recipientId: string, name: string) {
  const [manual, setManual] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();
  const copy = () => {
    startTransition(async () => {
      setManual(null);
      const outcome = await copySignerLink({ name, fetchLink: () => getRecipientLinkAction(envelopeId, recipientId), copy: copyText });
      const message = outcome.toast ?? outcome.error;
      if (message) toast(message);
      setManual(outcome.manualUrl);
    });
  };
  return { copy, pending, manual, dismiss: () => setManual(null) };
}
