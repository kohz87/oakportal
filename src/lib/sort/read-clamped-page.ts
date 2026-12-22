import { clampPage } from "./clamp-page";

/**
 * One page of a list that the database cuts, read again as the last page when the page asked for is past the end (an old
 * address, or rows that have gone since), so the list never shows empty. The result carries the page really read.
 */
export async function readClampedPage<T extends { total: number }>(asked: number, pageSize: number, read: (page: number) => Promise<T>): Promise<T & { page: number }> {
  const found = await read(asked);
  const page = clampPage(asked, found.total, pageSize);
  return { ...(page === asked ? found : await read(page)), page };
}
