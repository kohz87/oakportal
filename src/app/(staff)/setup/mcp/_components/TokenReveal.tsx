"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

export interface TokenRevealProps {
  token: string;
  message: string;
}

// Shows a new token once. Copy uses the clipboard when the browser allows it (it does not on plain http);
// otherwise the text can be selected by hand.
export function TokenReveal({ token, message }: TokenRevealProps) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    if (!navigator.clipboard) return;
    navigator.clipboard.writeText(token).then(
      () => setCopied(true),
      () => setCopied(false),
    );
  };
  return (
    <div className="stack">
      <p className="notice" role="status">{message} Copy it now. It is not shown again.</p>
      <code style={{ overflowWrap: "anywhere" }}>{token}</code>
      <div className="acts">
        <Button variant="primary" icon="copy" onClick={copy}>
          {copied ? "Copied" : "Copy token"}
        </Button>
      </div>
    </div>
  );
}
