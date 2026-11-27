"use client";

export interface PageThumbsProps {
  pageCount: number;
  page: number;
  markedPages: readonly number[];
  onPage: (page: number) => void;
}

// Page thumbnails in a sticky column. A dot marks a page that has fields.
export function PageThumbs({ pageCount, page, markedPages, onPage }: PageThumbsProps) {
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1);
  return (
    <div className="vthumbs">
      {pages.map((number) => (
        <button
          key={number}
          type="button"
          className={"vthumb" + (number === page ? " on" : "")}
          aria-label={"Page " + number} title={"Page " + number}
          aria-current={number === page ? "page" : undefined}
          onClick={() => onPage(number)}
        >
          <span className="vt-p" />
          <span className="vt-p s" />
          <span className="vt-p" />
          <b>{number}</b>
          {markedPages.includes(number) ? <i className="vt-dot" /> : null}
        </button>
      ))}
    </div>
  );
}
