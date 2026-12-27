"use client";

import type { ReactNode } from "react";
import { PdfReadyLink } from "./PdfReadyLink";
import { usePdfTab } from "./use-pdf-tab";

export interface PdfLinkProps {
  href: string;
  className: string;
  children: ReactNode;
}

// A link to a PDF the server makes when it is asked. A tab opens only when there is one; otherwise the reason stands beside the link. Pressed with a key held down it is a link like any other.
export function PdfLink({ href, className, children }: PdfLinkProps) {
  const { busy, error, ready, open, clear } = usePdfTab();
  return (
    <>
      <a
        href={href}
        target="_blank"
        rel="noopener"
        className={className}
        aria-disabled={busy || undefined}
        onClick={(event) => {
          if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          void open(href);
        }}
      >
        {children}
      </a>
      {error ? <span role="alert" className="form-error pdf-stop">{error}</span> : null}
      {ready ? <PdfReadyLink url={ready} onOpen={clear} /> : null}
    </>
  );
}
