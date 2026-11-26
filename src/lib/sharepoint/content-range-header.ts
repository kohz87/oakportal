import type { ByteRange } from "./chunk-ranges";

// The Content-Range value for one fragment: bytes first-last/total.
export function contentRangeHeader(range: ByteRange, totalBytes: number): string {
  return "bytes " + range.start + "-" + range.end + "/" + totalBytes;
}
