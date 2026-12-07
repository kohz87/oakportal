"use client";

import { Button, Pill } from "@/components/ui";
import { formatPageRange } from "@/server/vault/split/format-page-range";
import type { PageRange } from "@/server/vault/split/split-types";

export interface VaultSplitPickerProps {
  pageCount: number;
  cuts: ReadonlySet<number>;
  ranges: PageRange[];
  onToggle: (page: number) => void;
}

// The page thumbnails with a "cut after this page" toggle under each one, and the parts the cuts make.
export function VaultSplitPicker({ pageCount, cuts, ranges, onToggle }: VaultSplitPickerProps) {
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1);
  return (
    <>
      <div className="vsplit-pages">
        {pages.map((n) => (
          <div key={n} className="vsplit-cell">
            <div className="vthumb vsplit-thumb" role="img" aria-label={"Page " + n}>
              <span className="vt-p" />
              <span className="vt-p s" />
              <span className="vt-p" />
              <span className="vt-p s" />
              <b>{n}</b>
            </div>
            {n < pageCount ? (
              <Button
                size="sm"
                variant={cuts.has(n) ? "primary" : "default"}
                aria-pressed={cuts.has(n)}
                aria-label={"Split after page " + n}
                onClick={() => onToggle(n)}
              >
                {cuts.has(n) ? "Split here" : "Split after"}
              </Button>
            ) : (
              <span className="vsplit-end">End</span>
            )}
          </div>
        ))}
      </div>
      <ul className="vsplit-parts" aria-label="New documents">
        {ranges.map((range, index) => (
          <li key={range.from}>
            <Pill tone="blue">{"Part " + (index + 1)}</Pill>
            <span>{(range.from === range.to ? "Page " : "Pages ") + formatPageRange(range)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
