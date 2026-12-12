"use client";

import { useEffect, useRef, useState } from "react";
import { loadPdfDocument } from "@/app/(staff)/documents/esigning/new/_components/load-pdf-document";
import type { PageSize } from "../_lib/signing-model";

export interface PdfPagesState {
  status: "idle" | "loading" | "ready" | "error";
  sizes: PageSize[];
  retry(): void;
}

// The size of every page of one document, read once it is first wanted (its tab is opened, or it is shown). Stays loaded after
// that. The sizes give each page's placeholder the right shape before any canvas is drawn.
export function usePdfPages(src: string, wanted: boolean): PdfPagesState {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<{ status: PdfPagesState["status"]; sizes: PageSize[] }>({ status: "idle", sizes: [] });
  const started = useRef("");
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    const key = src + "#" + attempt;
    if (!wanted || started.current === key) return;
    started.current = key;
    setState({ status: "loading", sizes: [] });
    void (async () => {
      const pdf = await loadPdfDocument(src);
      const sizes: PageSize[] = [];
      for (let number = 1; number <= pdf.numPages; number++) {
        const page = await pdf.getPage(number);
        const viewport = page.getViewport({ scale: 1 });
        sizes.push({ width: viewport.width, height: viewport.height });
      }
      return sizes;
    })().then(
      (sizes) => {
        if (alive.current && started.current === key) setState({ status: "ready", sizes });
      },
      () => {
        if (alive.current && started.current === key) setState({ status: "error", sizes: [] });
      },
    );
  }, [src, wanted, attempt]);

  return {
    status: state.status,
    sizes: state.sizes,
    retry: () => setAttempt((value) => value + 1),
  };
}
