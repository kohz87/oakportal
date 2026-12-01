"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import { clampPage } from "../_lib/clamp-page";
import { usePdfDocument } from "../_lib/use-pdf-document";
import { viewerPages } from "../_lib/viewer-pages";
import { PageImage } from "./PageImage";
import { VaultPageText } from "./VaultPageText";
import { VaultPdfPage } from "./VaultPdfPage";
import { VaultThumbs } from "./VaultThumbs";
import { VaultViewerNav } from "./VaultViewerNav";

export interface ViewerPage {
  pageNumber: number;
  text: string | null;
}

export interface VaultViewerProps {
  kind: string;
  fileName: string;
  fileUrl: string;
  pages: ViewerPage[];
  highlight: string;
  /** Whether the page text card shows under each page (opened from the header "…"). */
  showText: boolean;
  /** Values the AI read from the document; marked when there is no search term. */
  aiTerms: readonly string[];
}

// The document viewer: one page at a time with thumbnails, or all pages in a column. PDFs are drawn in the browser;
// images show as they are; Word and Excel files have no pages here and are offered as downloads.
export function VaultViewer({ kind, fileName, fileUrl, pages: readPages, highlight, showText, aiTerms }: VaultViewerProps) {
  const [page, setPage] = useState(1);
  const [allPages, setAllPages] = useState(false);
  const [showMarks, setShowMarks] = useState(true);
  const isPdf = kind === "PDF";
  const pdf = usePdfDocument(isPdf ? fileUrl : null);
  // A file that was never read still shows: the PDF's own pages come from the browser, so the original is always there to check.
  const pages = viewerPages(readPages, kind, pdf.doc?.numPages ?? 0);
  const count = pages.length;
  if (count === 0) {
    return (
      <p className="vpage-empty">
        {pdf.error ?? (isPdf ? "Opening the file..." : "This kind of file cannot be shown here.")} <a href={fileUrl}>Download the file</a>.
      </p>
    );
  }
  const current = clampPage(page, count);
  const hasTerm = highlight.trim().length > 0;
  const terms = hasTerm ? [highlight] : aiTerms;
  const canMark = terms.length > 0;
  return (
    <div className="stack vault-viewer">
      {pdf.error ? <p role="alert" className="mut">{pdf.error}</p> : null}
      <div className="tools">
        <span className="mut">{hasTerm ? "Highlights show your search" : canMark ? "Highlights show what was read from the document" : readPages.length === 0 ? "Nothing has been read from this file, so you are seeing the original" : ""}</span>
        <span className="acts">
          {canMark ? (
            <Button size="sm" onClick={() => setShowMarks(!showMarks)} aria-pressed={showMarks}>
              {showMarks ? "Hide highlights" : "Show highlights"}
            </Button>
          ) : null}
          <Button size="sm" onClick={() => setAllPages(!allPages)} aria-pressed={allPages}>
            {allPages ? "One page" : "All pages"}
          </Button>
        </span>
      </div>
      {allPages ? (
        pages.map((p) => (
          <div key={p.pageNumber} className="vpage">
            {isPdf ? <VaultPdfPage doc={pdf.doc} pageNumber={p.pageNumber} /> : <PageImage src={fileUrl} alt={fileName} />}
            {showText ? <VaultPageText text={p.text} terms={terms} marks={showMarks && canMark} pageNumber={p.pageNumber} /> : null}
          </div>
        ))
      ) : (
        <div className="vview">
          <VaultThumbs count={count} current={current} onPick={setPage} />
          <div className="vpage">
            {isPdf ? <VaultPdfPage doc={pdf.doc} pageNumber={current} /> : <PageImage src={fileUrl} alt={fileName} />}
            <VaultViewerNav page={current} count={count} onChange={setPage} />
            {showText ? <VaultPageText text={pages[current - 1]?.text ?? null} terms={terms} marks={showMarks && canMark} pageNumber={current} /> : null}
          </div>
        </div>
      )}
    </div>
  );
}
