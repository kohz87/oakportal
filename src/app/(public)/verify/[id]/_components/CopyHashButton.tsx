"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { copyText } from "@/lib/browser/copy-text";

// Copies one file's SHA-256 fingerprint. The result is said in a polite status line, not a toast: the public page has no toasts.
export function CopyHashButton({ value, name }: { value: string; name: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  // "Copied" goes back to "Copy" after a moment.
  useEffect(() => {
    if (state !== "copied") return;
    const timer = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [state]);
  const copy = async () => {
    const ok = await copyText(value);
    setState(ok ? "copied" : "failed");
  };
  const message = state === "copied" ? "Fingerprint copied" : state === "failed" ? "Could not copy. Select the text instead." : "";
  return (
    <>
      <Button size="sm" icon="copy" aria-label={"Copy fingerprint of " + name} onClick={copy}>
        {state === "copied" ? "Copied" : "Copy"}
      </Button>
      {/* Seen only for a failure: on success the button itself says so, and an unseen line takes no room in the row. */}
      <span role="status" className={state === "failed" ? "foot-note" : "sr-only"}>{message}</span>
    </>
  );
}
