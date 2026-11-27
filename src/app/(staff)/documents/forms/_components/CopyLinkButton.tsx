"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { ManualCopyField } from "@/app/(staff)/_shared/ManualCopyField";
import { useCopyText } from "@/app/(staff)/_shared/use-copy-text";

export interface CopyLinkButtonProps {
  url: string;
  label?: string;
  size?: "sm";
}

// Copies a link to the clipboard (with a textarea fallback on plain HTTP) and says so in a toast and on the button for a moment.
// If nothing works, the link is shown selected so Ctrl C can finish the job.
export function CopyLinkButton({ url, label = "Copy link", size }: CopyLinkButtonProps) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const copyText = useCopyText();
  async function copy() {
    const ok = await copyText(url, "Link copied");
    setManual(!ok);
    setCopied(ok);
    if (ok) setTimeout(() => setCopied(false), 1600);
  }
  return (
    <>
      <Button type="button" size={size} icon="copy" onClick={copy}>
        {copied ? "Copied" : label}
      </Button>
      {manual ? <ManualCopyField text={url} label="Link" /> : null}
    </>
  );
}
