// The order a signer reads the fields in: page, then top to bottom, then left to right. Returns a new array.
export function sortSignerFields<T extends { pageNumber: number; yPercent: number; xPercent: number }>(fields: readonly T[]): T[] {
  return [...fields].sort((a, b) => a.pageNumber - b.pageNumber || a.yPercent - b.yPercent || a.xPercent - b.xPercent);
}
