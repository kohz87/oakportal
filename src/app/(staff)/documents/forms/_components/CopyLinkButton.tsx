"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

export interface CopyLinkButtonProps {
  url: string;
  label?: string;
  size?: "sm";
}

// Copies a link to the clipboard and says so on the button for a moment.
export function CopyLinkButton({ url, label = "Copy link", size }: CopyLinkButtonProps) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }
  return (
    <Button type="button" size={size} icon="copy" onClick={copy}>
      {copied ? "Copied" : label}
    </Button>
  );
}
