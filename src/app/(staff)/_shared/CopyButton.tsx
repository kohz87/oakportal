"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { ManualCopyField } from "./ManualCopyField";
import { useCopyText } from "./use-copy-text";

export interface CopyButtonProps {
  text: string;
  label?: string;
  /** What the toast and the fallback box call it. */
  noun?: string;
  size?: "sm";
}

// Copies a piece of text to the clipboard (with a textarea fallback on plain HTTP) and says so in a toast and on the button for a moment.
// If nothing works, the text is shown selected so Ctrl C can finish the job.
export function CopyButton({ text, label = "Copy", noun = "Link", size }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const copyText = useCopyText();
  async function copy() {
    const ok = await copyText(text, noun + " copied");
    setManual(!ok);
    setCopied(ok);
    if (ok) setTimeout(() => setCopied(false), 1600);
  }
  return (
    <>
      <Button type="button" size={size} icon="copy" onClick={copy}>
        {copied ? "Copied" : label}
      </Button>
      {manual ? <ManualCopyField text={text} label={noun} /> : null}
    </>
  );
}
