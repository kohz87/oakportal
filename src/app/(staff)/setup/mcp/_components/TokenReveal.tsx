"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { useCopyText } from "@/app/(staff)/_shared/use-copy-text";

export interface TokenRevealProps {
  token: string;
  message: string;
}

// Shows a new token once. Copy works on plain HTTP too (textarea fallback); if it still fails the token above stays selectable.
export function TokenReveal({ token, message }: TokenRevealProps) {
  const [copied, setCopied] = useState(false);
  const copyText = useCopyText();
  const copy = async () => setCopied(await copyText(token, "Token copied"));
  return (
    <div className="stack">
      <p className="notice" role="status">{message} Copy it now. It is not shown again.</p>
      <code className="wrap">{token}</code>
      <div className="acts">
        <Button variant="primary" icon="copy" onClick={copy}>
          {copied ? "Copied" : "Copy token"}
        </Button>
      </div>
    </div>
  );
}
