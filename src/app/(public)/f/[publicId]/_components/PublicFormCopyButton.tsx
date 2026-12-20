"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { copyTextToClipboard } from "./copy-text-to-clipboard";

export interface PublicFormCopyButtonProps {
  /** The text to copy (the resume link). */
  text: string;
  /** The id of the read-only box that shows the link, selected when copying is not possible. */
  inputId: string;
}

// Copies the resume link. Shown only after the page mounts: a page without script shows just the read-only box.
export function PublicFormCopyButton({ text, inputId }: PublicFormCopyButtonProps) {
  const [mounted, setMounted] = useState(false);
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (state !== "copied") return;
    const timer = window.setTimeout(() => setState("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [state]);

  if (!mounted) return null;

  async function copy() {
    if (await copyTextToClipboard(text)) {
      setState("copied");
      return;
    }
    setState("failed");
    const box = document.getElementById(inputId);
    if (box instanceof HTMLInputElement) {
      box.focus();
      box.select();
    }
  }

  return (
    <>
      <Button type="button" size="sm" icon="copy" onClick={copy}>
        Copy link
      </Button>
      <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Select the link and copy it" : ""}</span>
    </>
  );
}
