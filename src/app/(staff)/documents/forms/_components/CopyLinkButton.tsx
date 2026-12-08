"use client";

import { CopyButton } from "@/app/(staff)/_shared/CopyButton";

export interface CopyLinkButtonProps {
  url: string;
  label?: string;
  size?: "sm";
}

// Copies a link to the clipboard: the shared CopyButton, worded for a link.
export function CopyLinkButton({ url, label = "Copy link", size }: CopyLinkButtonProps) {
  return <CopyButton text={url} label={label} noun="Link" size={size} />;
}
