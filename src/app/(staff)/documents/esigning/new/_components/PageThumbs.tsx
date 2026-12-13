"use client";

import { useEffect, useRef } from "react";
import type { PageMark } from "../_lib/page-marks";
import { PageThumb } from "./PageThumb";

export interface PageThumbsProps {
  src: string;
  pageCount: number;
  page: number;
  // The fields of each page, for the marks on its thumbnail.
  marks: ReadonlyMap<number, PageMark[]>;
  onPage: (page: number) => void;
}

// Page thumbnails in a sticky column that scrolls on its own; the current page is kept in view.
export function PageThumbs({ src, pageCount, page, marks, onPage }: PageThumbsProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const strip = ref.current;
    const thumb = strip?.querySelector("[aria-current='page']");
    if (!strip || !thumb) return;
    // Only the strip scrolls: scrollIntoView would move the window too.
    const outer = strip.getBoundingClientRect();
    const inner = thumb.getBoundingClientRect();
    strip.scrollTop += Math.min(0, inner.top - outer.top) || Math.max(0, inner.bottom - outer.bottom);
    strip.scrollLeft += Math.min(0, inner.left - outer.left) || Math.max(0, inner.right - outer.right);
  }, [page]);
  return (
    <div className="vthumbs esg-thumbs" ref={ref}>
      {Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => (
        <PageThumb key={number} src={src} page={number} current={number === page} marks={marks.get(number) ?? []} onPage={onPage} />
      ))}
    </div>
  );
}
