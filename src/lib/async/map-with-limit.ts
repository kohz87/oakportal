// The results of work for each item, in the order of the items, with at most limit of them under way at once. After one fails no other is
// started, and its error is thrown.
export async function mapWithLimit<Item, Result>(items: readonly Item[], limit: number, work: (item: Item) => Promise<Result>): Promise<Result[]> {
  if (!Number.isInteger(limit) || limit < 1) throw new RangeError("The limit must be a whole number of 1 or more.");
  const results = new Array<Result>(items.length);
  const waiting = items.entries();
  let failed = false;
  const lane = async () => {
    for (const [index, item] of waiting) {
      if (failed) return;
      try {
        results[index] = await work(item);
      } catch (err) {
        failed = true;
        throw err;
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, lane));
  return results;
}
