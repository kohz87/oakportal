"use client";

import { useState } from "react";
import { Button, SearchBox } from "@/components/ui";
import { clampPage } from "../_lib/clamp-page";
import { usePdfDocument } from "../_lib/use-pdf-document";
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
  /** Values the AI read from the document; marked when there is no search term. */
  aiTerms: readonly string[];
}

// The document viewer: one page at a time with thumbnails, or all pages in a column. PDFs are drawn in the browser;
// images show as they are; Word and Excel files have no pages here and are offered as downloads.
export function VaultViewer({ kind, fileName, fileUrl, pages, highlight, aiTerms }: VaultViewerProps) {
  const [page, setPage] = useState(1);
  const [allPages, setAllPages] = useState(false);
  const [showMarks, setShowMarks] = useState(true);
  const searching = highlight.trim().length > 0;
  // The page text card is behind a button; it opens by itself when the person came here from a search.
  const [showText, setShowText] = useState(searching);
  const isPdf = kind === "PDF";
  const pdf = usePdfDocument(isPdf ? fileUrl : null);
  const count = pages.length;
  if (count === 0) {
    return (
      <p className="vpage-empty">
        This file has no pages to show here. <a href={fileUrl}>Download the file</a>.
      </p>
    );
  }
  const current = clampPage(page, count);
  const hasTerm = highlight.trim().length > 0;
  const terms = hasTerm ? [highlight] : aiTerms;
  const canMark = terms.length > 0;
  return (
    <div className="stack vault-viewer">
      <div className="tools">
        <span className="mut">{hasTerm ? "Highlights show your search" : "Highlights show what the AI read"}</span>
        <span className="acts">
          <form method="get" className="vault-find">
            <SearchBox type="search" name="q" placeholder="Find in this document" defaultValue={highlight} autoComplete="off" />
          </form>
          <Button size="sm" onClick={() => setShowMarks(!showMarks)} aria-pressed={showMarks}>
            {showMarks ? "Hide highlights" : "Show highlights"}
          </Button>
          <Button size="sm" onClick={() => setShowText(!showText)} aria-pressed={showText}>
            {showText ? "Hide page text" : "Page text"}
          </Button>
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
            {pdf.error ? <p className="mut">{pdf.error}</p> : null}
            <VaultViewerNav page={current} count={count} onChange={setPage} />
            {showText ? <VaultPageText text={pages[current - 1]?.text ?? null} terms={terms} marks={showMarks && canMark} pageNumber={current} /> : null}
          </div>
        </div>
      )}
    </div>
  );
}
