"use client";

import { useState, useTransition } from "react";
import { Button, useToast } from "@/components/ui";
import { copyText } from "@/lib/browser/copy-text";
import { linksText } from "../_lib/links-text";
import { getAllRecipientLinksAction } from "../actions/get-all-recipient-links-action";

// Copies every waiting signer's link, each with the signer's name, for staff who send the links themselves. A browser that
// refuses to copy gets the text in a selected box instead.
export function CopyAllLinksButton({ envelopeId }: { envelopeId: string }) {
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState<string | null>(null);
  const copy = () => {
    startTransition(async () => {
      setError(null);
      setManual(null);
      const result = await getAllRecipientLinksAction(envelopeId);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const text = linksText(result.links);
      if (await copyText(text)) {
        toast("Copied " + result.links.length + " signing " + (result.links.length === 1 ? "link" : "links"));
      } else {
        setManual(text);
      }
    });
  };
  return (
    <span className="stack esg-copy-all">
      <Button type="button" size="sm" icon="copy" disabled={pending} onClick={copy}>
        {pending ? "Copying…" : "Copy all links"}
      </Button>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      {manual !== null ? (
        <textarea className="input" aria-label="Signing links" readOnly rows={Math.min(8, manual.split("\n").length)} value={manual} ref={(el) => el?.select()} />
      ) : null}
    </span>
  );
}
