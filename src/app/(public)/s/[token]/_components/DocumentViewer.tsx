"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { Button } from "@/components/ui";
import { donePages } from "../_lib/done-pages";
import { scrollToField } from "../_lib/scroll-to-field";
import type { FieldGuide, OtherMark, SignDocument, SignField, SigningAnswers } from "../_lib/signing-model";
import { SigningPageSheet } from "./SigningPageSheet";
import { ThumbRail } from "./ThumbRail";
import { useOnline } from "./use-online";
import { usePdfPages } from "./use-pdf-pages";

// One document: its pages, the thumbnails beside them on wide screens, and the loading and error states. Pages are drawn as they
// come near the screen; the boxes are there from the start.
export function DocumentViewer({
  doc,
  marks,
  answers,
  currentId,
  invalidIds,
  currentProblem,
  guide,
  jump,
  zoom,
  visible,
  onActivate,
  onReload,
}: {
  doc: SignDocument;
  marks: OtherMark[];
  answers: SigningAnswers;
  currentId: string | null;
  invalidIds: string[];
  currentProblem?: string;
  guide?: FieldGuide;
  jump: { id: string; nonce: number } | null;
  zoom: number;
  visible: boolean;
  onActivate(field: SignField, box: { width: number; height: number } | null): void;
  onReload(): void;
}) {
  const pages = usePdfPages(doc.fileUrl, visible);
  const online = useOnline();
  const [page, setPage] = useState(1);
  const pagesRef = useRef<HTMLDivElement>(null);
  const jumpId = jump?.id ?? null;
  const jumpNonce = jump?.nonce ?? 0;
  const landed = useRef("");

  // A jump lands once the document is drawn, because the boxes only sit right once the page sizes are known.
  useEffect(() => {
    if (!visible || jumpId === null || !doc.fields.some((field) => field.id === jumpId)) return;
    // One jump lands once; coming back to this tab later must not pull the page back to it.
    const asked = jumpId + "#" + jumpNonce;
    if (landed.current === asked) return;
    const target = document.getElementById("box-" + jumpId);
    if (!target) return;
    if (pages.status === "ready" || pages.status === "error") landed.current = asked;
    scrollToField(target, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    // Runs again when the same jump is asked for twice (nonce) and when the pages arrive (status).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jumpId, jumpNonce, pages.status, visible]);

  function showPage(number: number) {
    pagesRef.current?.querySelector('[data-page="' + number + '"]')?.scrollIntoView({ block: "start" });
  }

  const marked = [...new Set(doc.fields.map((field) => field.page))];
  const numbers = Array.from({ length: doc.pageCount }, (_, index) => index + 1);
  const style = { "--zoom": zoom } as CSSProperties;

  return (
    <section aria-label={doc.name} className="sgn-doc">
      <ThumbRail src={doc.fileUrl} sizes={pages.sizes} pageCount={doc.pageCount} page={page} marked={marked} done={donePages(doc.fields, answers)} onPage={showPage} />
      <div ref={pagesRef} className="sgn-pages" style={style}>
        {pages.status === "loading" || pages.status === "idle" ? (
          <p className="foot-note" role="status">
            Loading the document…
          </p>
        ) : null}
        {pages.status === "error" ? (
          <div className="sgn-retry">
            <AuthNotice
              tone="bad"
              title={online ? "The document could not be loaded" : "No connection"}
              text={online ? "Try again, or reload the page." : "Connect again, then try again."}
            />
            <Button onClick={pages.retry}>Try again</Button>
            {online ? <Button onClick={onReload}>Reload page</Button> : null}
          </div>
        ) : null}
        {numbers.map((number) => (
          <SigningPageSheet
            key={number}
            src={doc.fileUrl}
            pageNumber={number}
            size={pages.sizes[number - 1] ?? null}
            ready={pages.status === "ready"}
            fields={doc.fields.filter((field) => field.page === number)}
            marks={marks.filter((mark) => mark.page === number)}
            answers={answers}
            currentId={currentId}
            invalidIds={invalidIds}
            currentProblem={currentProblem}
            guide={guide}
            onActivate={onActivate}
            onVisible={setPage}
          />
        ))}
      </div>
    </section>
  );
}
