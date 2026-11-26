import { assertFragmentSize } from "./assert-fragment-size";

export interface ByteRange {
  /** First byte, inclusive. */
  start: number;
  /** Last byte, inclusive. */
  end: number;
}

// Splits a file of totalBytes into fragments of fragmentBytes. Only the last fragment may be shorter.
export function chunkRanges(totalBytes: number, fragmentBytes: number): ByteRange[] {
  assertFragmentSize(fragmentBytes);
  if (!Number.isInteger(totalBytes) || totalBytes <= 0) {
    throw new RangeError("An empty file cannot be uploaded.");
  }
  const ranges: ByteRange[] = [];
  for (let start = 0; start < totalBytes; start += fragmentBytes) {
    ranges.push({ start, end: Math.min(start + fragmentBytes, totalBytes) - 1 });
  }
  return ranges;
}
