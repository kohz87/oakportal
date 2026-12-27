"use client";

import { useRef, useState } from "react";
import { fetchPdf } from "@/lib/http/fetch-pdf";

export interface PdfTab {
  busy: boolean;
  /** Why there is no PDF, in words. */
  error: string | null;
  /** The address of a PDF that is there while the browser kept its tab from opening: for a link to press. */
  ready: string | null;
  /** Answers why there is none, else null. */
  open: (href: string, form?: Readonly<Record<string, string>>) => Promise<string | null>;
  clear: () => void;
}

// Opens a PDF in a tab of its own once it is there. When it can't be made no tab opens, and the reason is for this page to say.
export function usePdfTab(): PdfTab {
  const working = useRef(false);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<{ error?: string; ready?: string }>({});
  const open = async (href: string, form?: Readonly<Record<string, string>>) => {
    if (working.current) return null;
    working.current = true;
    setBusy(true);
    setSaid({});
    const made = await fetchPdf(href, form);
    working.current = false;
    setBusy(false);
    if ("error" in made) {
      setSaid({ error: made.error });
      return made.error;
    }
    // A browser may refuse a tab when the PDF took long.
    const tab = window.open(made.url, "_blank");
    if (tab) tab.opener = null;
    else setSaid({ ready: made.url });
    return null;
  };
  return { busy, error: said.error ?? null, ready: said.ready ?? null, open, clear: () => setSaid({}) };
}
