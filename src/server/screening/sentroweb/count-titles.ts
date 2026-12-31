import type { SentrowebCategory } from "@/lib/screening/sentroweb-match";
import { PATTERNS, TITLES } from "./selectors";

export interface TitleCounts {
  counts: Partial<Record<SentrowebCategory, number>>;
  /** A heading that can't be read, stands there twice or is not known. */
  isOdd: boolean;
  /** Hits under a heading nobody knows. They still count. */
  otherHits: number;
}

// How many hits the headings of a result page say, per category.
export function countTitles(titles: readonly string[]): TitleCounts {
  const found: TitleCounts = { counts: {}, isOdd: false, otherHits: 0 };
  for (const raw of titles) {
    const [, title, number] = PATTERNS.title.exec(raw.replace(/\s+/g, " ").trim()) ?? [];
    const count = Number(number);
    if (title === undefined || !Number.isSafeInteger(count)) {
      found.isOdd = true;
    } else if (!Object.hasOwn(TITLES, title)) {
      found.isOdd = true;
      found.otherHits += count;
    } else {
      const category = TITLES[title]!;
      const before = found.counts[category];
      if (before !== undefined) found.isOdd = true;
      // Of a heading that stands there twice the larger number counts: a hit is never lost.
      found.counts[category] = Math.max(before ?? 0, count);
    }
  }
  return found;
}
