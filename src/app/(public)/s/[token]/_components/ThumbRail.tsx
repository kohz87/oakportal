"use client";

import type { PageSize } from "../_lib/signing-model";
import { PageThumb } from "./PageThumb";

// The page list beside a document on wide screens. Nothing is drawn for a one-page document, or on a phone.
export function ThumbRail({
  src,
  sizes,
  pageCount,
  page,
  marked,
  done = [],
  onPage,
}: {
  src: string;
  sizes: PageSize[];
  pageCount: number;
  page: number;
  marked: number[];
  done?: number[];
  onPage(page: number): void;
}) {
  if (pageCount < 2) return null;
  const numbers = Array.from({ length: pageCount }, (_, index) => index + 1);
  return (
    <nav className="sgn-rail" aria-label="Pages">
      {numbers.map((number) => (
        <PageThumb
          key={number}
          src={src}
          pageNumber={number}
          size={sizes[number - 1] ?? null}
          on={number === page}
          marked={marked.includes(number)}
          done={done.includes(number)}
          onPage={onPage}
        />
      ))}
    </nav>
  );
}
